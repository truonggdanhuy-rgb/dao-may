import * as THREE from 'three';
import { createToonMaterial } from '../engine/materials';
import {
  CircleCollider,
  createStratifiedRockGeometry,
  HarvestNodeHandle,
  mergeClean,
} from './islandFloraProps';

export interface StreamRockSpec {
  x: number;
  z: number;
  scale: number;
  /** Direction vector angle (atan2(dx, dz)) in which water flows past this rock */
  flowAngle: number;
}

export interface RiverWaterTextures {
  streamTex: THREE.CanvasTexture;
  fallTex: THREE.CanvasTexture;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

/**
 * Creates ultra-lightweight 128x128 procedural CanvasTextures for flowing stream
 * and cascading waterfall streaks. 100% WebGL1 & WebGL2 safe (no heavy FBM shaders),
 * keeping weak/old Android phones at smooth FPS.
 */
export function createRiverWaterTextures(): RiverWaterTextures {
  const size = 128;

  // 1) Gentle horizontal stream & pond shimmer texture (soft & glare-free)
  const streamCanvas = document.createElement('canvas');
  streamCanvas.width = size;
  streamCanvas.height = size;
  const sCtx = streamCanvas.getContext('2d');
  if (sCtx) {
    sCtx.fillStyle = '#D9EDF5';
    sCtx.fillRect(0, 0, size, size);

    // Subtle soft flowing water ribbons (tiled seamlessly vertically)
    for (let i = 0; i < 12; i++) {
      const x = (i * 23) % size;
      const y = (i * 37) % size;
      const w = 10 + (i % 3) * 4;
      const h = 28 + (i % 4) * 8;
      for (const oy of [-size, 0, size]) {
        const grad = sCtx.createLinearGradient(x, y + oy, x, y + oy + h);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.14)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        sCtx.fillStyle = grad;
        sCtx.beginPath();
        sCtx.ellipse(x, y + oy + h * 0.5, w * 0.28, h * 0.5, 0, 0, Math.PI * 2);
        sCtx.fill();
      }
    }
  }

  const streamTex = new THREE.CanvasTexture(streamCanvas);
  streamTex.wrapS = THREE.RepeatWrapping;
  streamTex.wrapT = THREE.RepeatWrapping;
  streamTex.repeat.set(1.5, 5.5);
  streamTex.colorSpace = THREE.SRGBColorSpace;

  // 2) Crisp vertical waterfall cascade streaks
  const fallCanvas = document.createElement('canvas');
  fallCanvas.width = size;
  fallCanvas.height = size;
  const fCtx = fallCanvas.getContext('2d');
  if (fCtx) {
    fCtx.fillStyle = '#E4E4E4';
    fCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 20; i++) {
      const x = (i * 19 + 5) % size;
      const y = (i * 31) % size;
      const w = 4 + (i % 3) * 3;
      const h = 34 + (i % 3) * 14;
      for (const oy of [-size, 0, size]) {
        const grad = fCtx.createLinearGradient(x, y + oy, x, y + oy + h);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.45, 'rgba(255,255,255,0.42)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        fCtx.fillStyle = grad;
        fCtx.fillRect(x - w * 0.5, y + oy, w, h);
      }
    }
  }

  const fallTex = new THREE.CanvasTexture(fallCanvas);
  fallTex.wrapS = THREE.RepeatWrapping;
  fallTex.wrapT = THREE.RepeatWrapping;
  fallTex.repeat.set(1.2, 3.0);
  fallTex.colorSpace = THREE.SRGBColorSpace;

  return {
    streamTex,
    fallTex,
    update: (elapsed: number, delta: number) => {
      // Gentle soothing downstream current & subtle lateral shimmer
      streamTex.offset.y = (streamTex.offset.y - delta * 0.22) % 1;
      streamTex.offset.x = Math.sin(elapsed * 0.65) * 0.035;
      // Brisk downward cascading waterfall flow
      fallTex.offset.y = (fallTex.offset.y - delta * 1.15) % 1;
    },
    dispose: () => {
      streamTex.dispose();
      fallTex.dispose();
    },
  };
}

export interface RiverRocksAndWakesResult {
  update: (elapsed: number) => void;
}

/**
 * Places sculpted wet river rocks inside the stream and drives lightweight,
 * zero-GC water-hitting-rock collision visuals (upstream foam bow-waves +
 * downstream trailing V-wake ripples) in just 3 instanced draw calls.
 */
export function buildRiverRocksAndWakes(
  group: THREE.Group,
  rocks: StreamRockSpec[],
  getBedY: (x: number, z: number) => number,
  getWaterY: (x: number, z: number) => number,
  colliders?: CircleCollider[],
  harvestNodes?: HarvestNodeHandle[],
  plateau: 'lower' | 'upper' = 'lower',
  idPrefix = 'stream',
): RiverRocksAndWakesResult {
  if (rocks.length === 0) {
    return { update: () => {} };
  }

  const dummy = new THREE.Object3D();

  // Sculpted river boulder + subtle top moss patch
  const rockMain = createStratifiedRockGeometry(311, 0.58, 0.36, 0.52);
  const rockSub = createStratifiedRockGeometry(419, 0.34, 0.24, 0.32);
  rockSub.translate(0.32, -0.06, 0.16);
  const riverRockGeo = mergeClean([rockMain, rockSub]);

  const mossCapGeo = new THREE.SphereGeometry(
    0.36,
    8,
    6,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.48,
  );
  mossCapGeo.scale(1.12, 0.32, 0.96);
  mossCapGeo.translate(-0.04, 0.22, -0.02);

  const rockInst = new THREE.InstancedMesh(
    riverRockGeo,
    createToonMaterial('#FFFFFF'),
    rocks.length,
  );
  const mossInst = new THREE.InstancedMesh(
    mossCapGeo,
    createToonMaterial('#5EAA4C'),
    rocks.length,
  );

  const rockColors = [
    new THREE.Color('#7C848C'),
    new THREE.Color('#6F7880'),
    new THREE.Color('#8A887E'),
  ];

  // Upstream bow-wave crescent foam (wraps around the -flow side where water hits the rock)
  const bowArcGeo = new THREE.TorusGeometry(0.62, 0.052, 5, 14, Math.PI * 0.92);
  bowArcGeo.rotateX(Math.PI / 2);
  // Orient arc toward -Z (upstream) by default
  bowArcGeo.rotateY(Math.PI * 0.04);

  const bowMat = new THREE.MeshBasicMaterial({
    color: '#F2FCFF',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const bowInst = new THREE.InstancedMesh(bowArcGeo, bowMat, rocks.length);
  bowInst.renderOrder = 4;

  // Downstream V-wake / trailing ripple arcs (2 animated waves per rock)
  const wakeGeo = new THREE.TorusGeometry(0.58, 0.032, 4, 14, Math.PI * 0.65);
  wakeGeo.rotateX(Math.PI / 2);
  wakeGeo.rotateY(Math.PI * 1.175);

  const wakeMat = new THREE.MeshBasicMaterial({
    color: '#E6FAFF',
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const wakeCount = rocks.length * 2;
  const wakeInst = new THREE.InstancedMesh(wakeGeo, wakeMat, wakeCount);
  wakeInst.renderOrder = 3;

  const rockMeta: {
    x: number;
    z: number;
    wy: number;
    scale: number;
    flowAngle: number;
    phase: number;
  }[] = [];

  rocks.forEach((spec, idx) => {
    const bedY = getBedY(spec.x, spec.z);
    const wy = getWaterY(spec.x, spec.z);
    // Sit naturally grounded in riverbed while cresting cleanly above waterline
    const rockY = Math.max(bedY + 0.05, wy - 0.1 * spec.scale);

    dummy.position.set(spec.x, rockY, spec.z);
    dummy.rotation.set(0, spec.flowAngle + (idx % 3) * 0.6, 0);
    dummy.scale.setScalar(spec.scale);
    dummy.updateMatrix();
    rockInst.setMatrixAt(idx, dummy.matrix);
    mossInst.setMatrixAt(idx, dummy.matrix);
    rockInst.setColorAt(idx, rockColors[idx % rockColors.length]);

    if (colliders && spec.scale >= 0.8) {
      colliders.push({
        x: spec.x,
        z: spec.z,
        radius: 0.48 * spec.scale,
        jumpTopY: wy + 0.36 * spec.scale,
      });
    }

    if (harvestNodes) {
      const baseRotY = spec.flowAngle + (idx % 3) * 0.6;
      const shakeDummy = new THREE.Object3D();
      harvestNodes.push({
        id: `${idPrefix}_rock_${idx}`,
        kind: 'rock',
        x: spec.x,
        y: rockY,
        z: spec.z,
        radius: Math.max(0.45, 0.56 * spec.scale),
        plateau,
        applyShake: (wx, wz) => {
          shakeDummy.position.set(spec.x, rockY, spec.z);
          shakeDummy.rotation.set(wx, baseRotY, wz);
          shakeDummy.scale.setScalar(spec.scale);
          shakeDummy.updateMatrix();
          rockInst.setMatrixAt(idx, shakeDummy.matrix);
          mossInst.setMatrixAt(idx, shakeDummy.matrix);
          rockInst.instanceMatrix.needsUpdate = true;
          mossInst.instanceMatrix.needsUpdate = true;
        },
      });
    }

    rockMeta.push({
      x: spec.x,
      z: spec.z,
      wy,
      scale: spec.scale,
      flowAngle: spec.flowAngle,
      phase: idx * 0.43,
    });
  });

  [rockInst, mossInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  bowInst.frustumCulled = false;
  wakeInst.frustumCulled = false;
  group.add(bowInst, wakeInst);

  return {
    update: (elapsed: number) => {
      for (let i = 0; i < rockMeta.length; i++) {
        const rm = rockMeta[i];
        const sinA = Math.sin(rm.flowAngle);
        const cosA = Math.cos(rm.flowAngle);

        // 1) Water slamming into upstream rock face creates pulsing bow foam
        const pulse = 1 + Math.sin(elapsed * 2.8 + rm.phase) * 0.08;
        const bowOffset = -0.08 * rm.scale;
        dummy.position.set(
          rm.x + sinA * bowOffset,
          rm.wy + 0.028,
          rm.z + cosA * bowOffset,
        );
        dummy.rotation.set(0, rm.flowAngle, 0);
        dummy.scale.set(
          rm.scale * 0.92 * pulse,
          1,
          rm.scale * 0.88 * pulse,
        );
        dummy.updateMatrix();
        bowInst.setMatrixAt(i, dummy.matrix);

        // 2) Two downstream wake arcs drifting & widening past the rock
        for (let k = 0; k < 2; k++) {
          const t = ((elapsed * 0.48 + rm.phase + k * 0.5) % 1);
          const drift = (0.14 + t * 0.85) * rm.scale;
          const expand = rm.scale * (0.82 + t * 0.72);
          const thinFade = Math.max(0.05, 1 - t);
          dummy.position.set(
            rm.x + sinA * drift,
            rm.wy + 0.02,
            rm.z + cosA * drift,
          );
          dummy.rotation.set(0, rm.flowAngle, 0);
          dummy.scale.set(expand, thinFade, expand * 1.15);
          dummy.updateMatrix();
          wakeInst.setMatrixAt(i * 2 + k, dummy.matrix);
        }
      }
      bowInst.instanceMatrix.needsUpdate = true;
      wakeInst.instanceMatrix.needsUpdate = true;
    },
  };
}

export interface StreamAquaticFloraOptions {
  /** [x, z, scale, rotY] along water edge for arching riverside sedges */
  sedges: [number, number, number, number][];
  /** [x, z, scale] floating duckweed / water clover patches on water surface */
  duckweeds: [number, number, number][];
  /** [x, z, scale] broad-leaf arrowhead / water taro plants in shallow edge */
  waterTaros: [number, number, number][];
  /** [x, z, scale] smooth submerged/shallow river pebbles */
  riverPebbles: [number, number, number][];
}

/**
 * Adds lush, lightweight instanced riverbank & instream aquatic vegetation
 * (arching sedges, floating duckweed/water-clover, arrowhead water taro, and riverbed pebbles).
 */
export function populateStreamAquaticFlora(
  group: THREE.Group,
  getBedY: (x: number, z: number) => number,
  getWaterY: (x: number, z: number) => number,
  opts: StreamAquaticFloraOptions,
) {
  const dummy = new THREE.Object3D();

  // 1) Arching Riverside Sedge / Fountain Grass ("Cỏ lác ven suối")
  if (opts.sedges.length > 0) {
    const sedgeParts: THREE.BufferGeometry[] = [];
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const h = 0.42 + (b % 3) * 0.11;
      const blade = new THREE.ConeGeometry(0.032, h, 4);
      blade.translate(0, h * 0.5, 0);
      blade.rotateZ(0.45 + (b % 2) * 0.16);
      blade.rotateY(ba);
      blade.translate(Math.cos(ba) * 0.04, 0, Math.sin(ba) * 0.04);
      sedgeParts.push(blade);
    }
    const sedgeGeo = mergeClean(sedgeParts);
    const sedgeInst = new THREE.InstancedMesh(
      sedgeGeo,
      createToonMaterial('#FFFFFF'),
      opts.sedges.length,
    );
    const sedgePalette = [
      new THREE.Color('#53AA52'),
      new THREE.Color('#6BC35E'),
      new THREE.Color('#47944C'),
    ];
    opts.sedges.forEach(([sx, sz, ss, srot], idx) => {
      const gy = Math.min(getBedY(sx, sz), getWaterY(sx, sz) - 0.06);
      dummy.position.set(sx, gy, sz);
      dummy.rotation.set(0, srot, 0);
      dummy.scale.setScalar(ss);
      dummy.updateMatrix();
      sedgeInst.setMatrixAt(idx, dummy.matrix);
      sedgeInst.setColorAt(idx, sedgePalette[idx % sedgePalette.length]);
    });
    sedgeInst.instanceMatrix.needsUpdate = true;
    if (sedgeInst.instanceColor) sedgeInst.instanceColor.needsUpdate = true;
    sedgeInst.computeBoundingSphere();
    group.add(sedgeInst);
  }

  // 2) Floating Water Clover / Duckweed Clusters ("Bèo tấm & Rau bợ nổi")
  if (opts.duckweeds.length > 0) {
    const cloverParts: THREE.BufferGeometry[] = [];
    const offsets: [number, number, number][] = [
      [0, 0, 0.11],
      [0.14, 0.07, 0.085],
      [-0.12, 0.1, 0.095],
      [0.06, -0.13, 0.08],
      [-0.14, -0.08, 0.075],
    ];
    for (const [ox, oz, r] of offsets) {
      const pad = new THREE.CylinderGeometry(r, r * 0.94, 0.018, 9);
      pad.translate(ox, 0, oz);
      cloverParts.push(pad);
    }
    const cloverGeo = mergeClean(cloverParts);
    const cloverInst = new THREE.InstancedMesh(
      cloverGeo,
      createToonMaterial('#FFFFFF'),
      opts.duckweeds.length,
    );
    const cloverPalette = [
      new THREE.Color('#64C45E'),
      new THREE.Color('#7BD66E'),
      new THREE.Color('#52AE54'),
    ];
    opts.duckweeds.forEach(([dx, dz, ds], idx) => {
      const wy = getWaterY(dx, dz) + 0.014;
      dummy.position.set(dx, wy, dz);
      dummy.rotation.set(0, idx * 1.35, 0);
      dummy.scale.setScalar(ds);
      dummy.updateMatrix();
      cloverInst.setMatrixAt(idx, dummy.matrix);
      cloverInst.setColorAt(idx, cloverPalette[idx % cloverPalette.length]);
    });
    cloverInst.instanceMatrix.needsUpdate = true;
    if (cloverInst.instanceColor) cloverInst.instanceColor.needsUpdate = true;
    cloverInst.computeBoundingSphere();
    group.add(cloverInst);
  }

  // 3) Shallow-Water Arrowhead / Water Taro ("Rau mác / Môn nước")
  if (opts.waterTaros.length > 0) {
    const taroParts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.2;
      const h = 0.26 + (i % 2) * 0.09;
      const stem = new THREE.CylinderGeometry(0.012, 0.016, h, 5);
      stem.translate(0, h * 0.5, 0);
      stem.rotateZ(0.22);
      stem.rotateY(a);
      taroParts.push(stem);

      const leaf = new THREE.SphereGeometry(0.11, 7, 5);
      leaf.scale(1.05, 0.22, 1.45);
      leaf.rotateX(0.32);
      leaf.translate(
        Math.cos(a) * 0.09,
        h + 0.01,
        Math.sin(a) * 0.09,
      );
      leaf.rotateY(a * 0.2);
      taroParts.push(leaf);
    }
    const taroGeo = mergeClean(taroParts);
    const taroInst = new THREE.InstancedMesh(
      taroGeo,
      createToonMaterial('#FFFFFF'),
      opts.waterTaros.length,
    );
    const taroPalette = [
      new THREE.Color('#4BA854'),
      new THREE.Color('#5EBC62'),
    ];
    opts.waterTaros.forEach(([tx, tz, ts], idx) => {
      const gy = Math.min(getBedY(tx, tz), getWaterY(tx, tz) - 0.1);
      dummy.position.set(tx, gy, tz);
      dummy.rotation.set(0, idx * 1.45, 0);
      dummy.scale.setScalar(ts);
      dummy.updateMatrix();
      taroInst.setMatrixAt(idx, dummy.matrix);
      taroInst.setColorAt(idx, taroPalette[idx % taroPalette.length]);
    });
    taroInst.instanceMatrix.needsUpdate = true;
    if (taroInst.instanceColor) taroInst.instanceColor.needsUpdate = true;
    taroInst.computeBoundingSphere();
    group.add(taroInst);
  }

  // 4) Smooth Submerged & Shoreline River Pebbles ("Đá cuội lòng suối")
  if (opts.riverPebbles.length > 0) {
    const pebbleGeo = new THREE.SphereGeometry(0.22, 8, 6);
    pebbleGeo.scale(1.2, 0.52, 0.95);
    const pebbleInst = new THREE.InstancedMesh(
      pebbleGeo,
      createToonMaterial('#FFFFFF'),
      opts.riverPebbles.length,
    );
    const pebbleTints = [
      new THREE.Color('#979D9E'),
      new THREE.Color('#B3AA9C'),
      new THREE.Color('#848B92'),
    ];
    opts.riverPebbles.forEach(([px, pz, ps], idx) => {
      const gy = getBedY(px, pz);
      dummy.position.set(px, gy + 0.03, pz);
      dummy.rotation.set(0, idx * 1.12, 0);
      dummy.scale.setScalar(ps);
      dummy.updateMatrix();
      pebbleInst.setMatrixAt(idx, dummy.matrix);
      pebbleInst.setColorAt(idx, pebbleTints[idx % pebbleTints.length]);
    });
    pebbleInst.instanceMatrix.needsUpdate = true;
    if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
    pebbleInst.computeBoundingSphere();
    group.add(pebbleInst);
  }
}
