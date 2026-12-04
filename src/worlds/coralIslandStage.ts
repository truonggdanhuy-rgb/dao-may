import * as THREE from 'three';
import { createToonMaterial } from '../engine/materials';
import { buildCloudBoat, CloudBoatAnchorInfo } from './islandLandmarks';
import {
  mergeClean,
  type CircleCollider,
  type FruitTreeHandle,
  type FruitTreeInfo,
} from './islandFloraProps';
import type { PicnicSeatInfo } from './upperTownPlateau';

export const CORAL_SURFACE_Y = 0.0;
export const CORAL_MAX_RADIUS = 49.5;

export interface CoralIslandStage {
  group: THREE.Group;
  getGroundHeight: (x: number, z: number, currentY?: number) => number;
  getSeabedHeight: (x: number, z: number) => number;
  resolveCollision: (
    x: number,
    z: number,
    actorRadius?: number,
    currentY?: number,
    airHeight?: number,
    isDragonFlying?: boolean,
  ) => { x: number; z: number };
  getSpawnPoint: () => { x: number; y: number; z: number };
  getCloudBoatAnchor: () => CloudBoatAnchorInfo;
  getCloudBoatRayTargets: () => THREE.Object3D[];
  getDockSignPos: () => { x: number; y: number; z: number };
  getPicnicSeats: () => PicnicSeatInfo[];
  getPicnicCenter: () => { x: number; z: number };
  getFruitTreeNodes: () => FruitTreeInfo[];
  harvestFruitTree: (id: string) => boolean;
  triggerHarvestHit: (id: string, dirX: number, dirZ: number) => void;
  applyCameraEnvironment: (scene: THREE.Scene, camY: number) => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

const PIER_MIN_X = 7.2;
const PIER_MAX_X = 16.0;
const PIER_HALF_Z = 1.05;
const PIER_DECK_Y = 0.62;

/**
 * Smooth coral sand island + gentle turquoise lagoon + deep sunlit Long Cung reef floor.
 */
export function getCoralSeabedHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);

  let h = 0;
  if (r <= 6.8) {
    const t = r / 6.8;
    h = 0.94 - t * t * 0.28;
  } else if (r <= 10.6) {
    const t = (r - 6.8) / 3.8;
    const smooth = t * t * (3 - 2 * t);
    h = 0.66 - smooth * 1.66;
  } else if (r <= 17.5) {
    const t = (r - 10.6) / 6.9;
    const smooth = t * t * (3 - 2 * t);
    h = -1.0 - smooth * 3.6;
  } else if (r <= 34.0) {
    const t = (r - 17.5) / 16.5;
    h = -4.6 - Math.sin(t * Math.PI * 0.5) * 2.15;
  } else if (r <= 46.5) {
    // Broad outer coral shelf & scenic sandbar ridges
    const t = (r - 34.0) / 12.5;
    h = -6.75 + Math.sin(t * Math.PI) * 1.25 - t * 0.85;
  } else {
    h = -7.6;
  }

  // Gentle sand ripples + flat sunken plaza under Long Cung Palace (-16.5, -12.5)
  if (r > 9.8) {
    const waveWeight = THREE.MathUtils.clamp((r - 9.8) / 5.0, 0, 1);
    const undulation =
      Math.sin(x * 0.2 + z * 0.14) * 0.34 +
      Math.cos(z * 0.24 - x * 0.16) * 0.28;

    // Smooth flat terrace beneath Long Cung Dragon Palace (-18.5, -14.5) & Gate (-16.0, 12.0)
    const palaceDist = Math.hypot(x + 18.5, z + 14.5);
    const gateDist = Math.hypot(x + 16.0, z - 12.0);
    const flattenFactor =
      palaceDist < 6.2
        ? THREE.MathUtils.clamp((palaceDist - 3.6) / 2.6, 0, 1)
        : gateDist < 4.5
          ? THREE.MathUtils.clamp((gateDist - 2.2) / 2.3, 0, 1)
          : 1;

    h += undulation * waveWeight * flattenFactor;
  }

  return h;
}

function isOnCoralPier(x: number, z: number): boolean {
  return x >= PIER_MIN_X && x <= PIER_MAX_X && Math.abs(z) <= PIER_HALF_Z;
}

function createWaterWaveTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4EE5FA';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 48; i++) {
      const rx = (Math.sin(i * 12.7) * 0.5 + 0.5) * size;
      const ry = (Math.cos(i * 19.3) * 0.5 + 0.5) * size;
      const rad = 16 + (i % 5) * 9;
      const grad = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
      grad.addColorStop(0, 'rgba(235, 254, 255, 0.48)');
      grad.addColorStop(0.55, 'rgba(110, 240, 255, 0.2)');
      grad.addColorStop(1, 'rgba(56, 215, 245, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCausticsTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(215, 255, 255, 0.52)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 24; i++) {
      const cx = (i * 73) % size;
      const cy = (i * 139) % size;
      const r = 18 + (i % 4) * 11;
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          ctx.beginPath();
          ctx.ellipse(
            cx + ox,
            cy + oy,
            r,
            r * 0.72,
            (i * 0.6) % Math.PI,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCoralIslandStage(scene: THREE.Scene): CoralIslandStage {
  const group = new THREE.Group();
  scene.add(group);

  const colliders: CircleCollider[] = [];
  const underwaterColliders: CircleCollider[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // ---------------------------------------------------------------------------
  // 0. Bright Sunlit Tropical 3-Point + Ambient Lighting (Vibrant Surface & Luminous Long Cung!)
  // ---------------------------------------------------------------------------
  const ambLight = new THREE.AmbientLight('#FFFDF8', 0.72);
  group.add(ambLight);

  const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#FFE89E', 1.04);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFF7DF', 1.12);
  keyLight.position.set(14, 24, 14);
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#BDF4FF', 0.48);
  rimLight.position.set(-14, 10, -12);
  group.add(rimLight);

  // ---------------------------------------------------------------------------
  // 1. Vibrant Coral Sand Island + Crystal Turquoise Lagoon + Expansive Reef Basin
  // ---------------------------------------------------------------------------
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(118, 118, 118, 118));
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colorArray = new Float32Array(posAttr.count * 3);
  const cGrassCenter = new THREE.Color('#4CD944');
  const cSandWarm = new THREE.Color('#FFEB99');
  const cSandWet = new THREE.Color('#FFD275');
  const cShallowLagoon = new THREE.Color('#4CF2EE');
  const cMidReef = new THREE.Color('#19C4DC');
  const cDeepOcean = new THREE.Color('#0E7FC2');
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const r = Math.hypot(vx, vz);
    const vy = getCoralSeabedHeight(vx, vz);
    posAttr.setY(i, vy);

    if (r < 4.8 && vy > 0.4) {
      const grassMix = THREE.MathUtils.clamp((r - 2.6) / 2.2, 0, 1);
      const smoothMix = grassMix * grassMix * (3 - 2 * grassMix);
      tmpCol.copy(cGrassCenter).lerp(cSandWarm, smoothMix);
    } else if (vy >= 0.35) {
      tmpCol.copy(cSandWarm);
    } else if (vy >= -0.22) {
      const t = (0.35 - vy) / 0.57;
      tmpCol.copy(cSandWarm).lerp(cSandWet, t);
    } else if (vy >= -2.1) {
      const t = (-0.22 - vy) / 1.88;
      tmpCol.copy(cSandWet).lerp(cShallowLagoon, t);
    } else if (vy >= -5.2) {
      const t = (-2.1 - vy) / 3.1;
      tmpCol.copy(cShallowLagoon).lerp(cMidReef, t);
    } else {
      const t = Math.min(1, (-5.2 - vy) / 2.6);
      tmpCol.copy(cMidReef).lerp(cDeepOcean, t);
    }

    colorArray[i * 3] = tmpCol.r;
    colorArray[i * 3 + 1] = tmpCol.g;
    colorArray[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    createToonMaterial('#FFFFFF', {
      vertexColors: true,
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Shimmering sunlit caustics hovering just above submerged seabed
  const causticsTex = createCausticsTexture();
  causticsTex.repeat.set(11, 11);
  disposableTexs.push(causticsTex);
  const causticsGeo = trackGeo(new THREE.PlaneGeometry(110, 110, 76, 76));
  causticsGeo.rotateX(-Math.PI / 2);
  const cPos = causticsGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i);
    const vz = cPos.getZ(i);
    const y = getCoralSeabedHeight(vx, vz);
    cPos.setY(i, y < -0.1 ? y + 0.08 : y - 0.6);
  }
  const causticsMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: causticsTex,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const causticsMesh = new THREE.Mesh(causticsGeo, causticsMat);
  group.add(causticsMesh);

  // ---------------------------------------------------------------------------
  // 2. Sculpted Curved Harvestable Coconut Palms, Sky-Style Flowering Bushes & 2-Seat Picnic
  // ---------------------------------------------------------------------------
  const trunkWoodMat = trackMat(createToonMaterial('#C27D44'));
  const trunkCollarMat = trackMat(createToonMaterial('#DF9F66'));
  const palmLeafMat = trackMat(createToonMaterial('#2CCB52'));
  const palmLeafLightMat = trackMat(createToonMaterial('#5DE65C'));
  const coconutHuskMat = trackMat(createToonMaterial('#65A30D'));
  const coconutShellMat = trackMat(createToonMaterial('#7C4B2C'));
  const sandShellMat = trackMat(createToonMaterial('#FFF0EC'));
  const sandStarMat = trackMat(createToonMaterial('#FF6B95'));

  // Helper to sculpt a smooth tapered curved palm trunk along a CatmullRomCurve3
  const buildSmoothPalmTrunkGeometry = (): {
    barkGeo: THREE.BufferGeometry;
    ringsGeo: THREE.BufferGeometry;
    crownLocalPos: THREE.Vector3;
  } => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.95, 0.14),
      new THREE.Vector3(0, 1.95, 0.38),
      new THREE.Vector3(0, 2.95, 0.62),
      new THREE.Vector3(0, 3.62, 0.8),
    ]);
    const radialSegs = 12;
    const heightSegs = 22;
    const frames = curve.computeFrenetFrames(heightSegs, false);

    const positions: number[] = [];
    const indices: number[] = [];
    const ringGeos: THREE.BufferGeometry[] = [];
    const tmpP = new THREE.Vector3();
    const tmpN = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const tmpV = new THREE.Vector3();

    for (let i = 0; i <= heightSegs; i++) {
      const t = i / heightSegs;
      curve.getPointAt(t, tmpP);
      tmpN.copy(frames.normals[i]);
      tmpB.copy(frames.binormals[i]);

      // Gentle flare at base, smooth organic taper upward
      const baseFlare = Math.exp(-t * 6.0) * 0.06;
      const radius = 0.215 - t * 0.1 + baseFlare;

      for (let j = 0; j <= radialSegs; j++) {
        const ang = (j / radialSegs) * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        tmpV
          .copy(tmpP)
          .addScaledVector(tmpN, cosA * radius)
          .addScaledVector(tmpB, sinA * radius);
        positions.push(tmpV.x, tmpV.y, tmpV.z);
      }
    }

    // Verify triangle winding against outward radial direction so trunk is 100% solid (never inside-out!)
    const ringStride = radialSegs + 1;
    const pA = new THREE.Vector3(positions[0], positions[1], positions[2]);
    const pB = new THREE.Vector3(positions[ringStride * 3], positions[ringStride * 3 + 1], positions[ringStride * 3 + 2]);
    const pD = new THREE.Vector3(positions[3], positions[4], positions[5]);
    const e1 = new THREE.Vector3().subVectors(pB, pA);
    const e2 = new THREE.Vector3().subVectors(pD, pA);
    const triNormal = new THREE.Vector3().crossVectors(e1, e2);
    const outRadial = new THREE.Vector3().subVectors(pA, curve.getPointAt(0));
    const flipWinding = triNormal.dot(outRadial) < 0;

    for (let i = 0; i < heightSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * ringStride + j;
        const b = (i + 1) * ringStride + j;
        const c = (i + 1) * ringStride + (j + 1);
        const d = i * ringStride + (j + 1);
        if (flipWinding) {
          indices.push(a, d, b, b, d, c);
        } else {
          indices.push(a, b, d, b, c, d);
        }
      }
    }

    // Solid bottom & crown caps so trunk is watertight from every camera angle
    const botCenterIdx = positions.length / 3;
    const pBot = curve.getPointAt(0);
    positions.push(pBot.x, pBot.y, pBot.z);
    for (let j = 0; j < radialSegs; j++) {
      const a = j;
      const d = j + 1;
      indices.push(botCenterIdx, a, d);
    }

    const topCenterIdx = positions.length / 3;
    const pTop = curve.getPointAt(1);
    positions.push(pTop.x, pTop.y, pTop.z);
    const topStart = heightSegs * ringStride;
    for (let j = 0; j < radialSegs; j++) {
      const a = topStart + j;
      const d = topStart + j + 1;
      indices.push(topCenterIdx, d, a);
    }

    const barkGeo = new THREE.BufferGeometry();
    barkGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    barkGeo.setIndex(indices);
    barkGeo.computeVertexNormals();

    // Subtle flush bark ring bands along the smooth curve
    const up = new THREE.Vector3(0, 1, 0);
    const tangent = new THREE.Vector3();
    const q = new THREE.Quaternion();
    for (let rIdx = 1; rIdx <= 6; rIdx++) {
      const t = rIdx / 7.2;
      curve.getPointAt(t, tmpP);
      curve.getTangentAt(t, tangent).normalize();
      q.setFromUnitVectors(up, tangent);
      const rRad = 0.215 - t * 0.1 + Math.exp(-t * 6.0) * 0.06 + 0.008;
      const ring = new THREE.TorusGeometry(rRad, 0.018, 6, 14);
      ring.rotateX(Math.PI / 2);
      ring.applyQuaternion(q);
      ring.translate(tmpP.x, tmpP.y, tmpP.z);
      ringGeos.push(ring);
    }

    return {
      barkGeo: trackGeo(barkGeo),
      ringsGeo: trackGeo(mergeClean(ringGeos)),
      crownLocalPos: new THREE.Vector3(0, 3.68, 0.82),
    };
  };

  const palmTrunkGeom = buildSmoothPalmTrunkGeometry();
  const palmSegGeo = trackGeo(new THREE.SphereGeometry(0.32, 9, 6));
  const cocoFruitGeo = trackGeo(new THREE.SphereGeometry(0.165, 11, 8));
  const cocoCapGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.045, 7));

  const palmSpecs: [number, number, number, number][] = [
    [-4.3, -3.5, 1.06, 0.25],
    [-5.5, 2.4, 0.94, 1.45],
    [2.7, -5.0, 1.02, -0.8],
    [4.2, 4.3, 0.94, 2.3],
    [-1.4, 5.6, 0.98, -2.1],
  ];

  const fruitTrees: FruitTreeHandle[] = [];
  const animatedPalms: {
    group: THREE.Group;
    phase: number;
    wobbleX: number;
    wobbleZ: number;
    handle: FruitTreeHandle;
  }[] = [];

  palmSpecs.forEach(([px, pz, sc, rotY], idx) => {
    const gy = getCoralSeabedHeight(px, pz);
    const palm = new THREE.Group();
    palm.position.set(px, gy - 0.06, pz);
    palm.rotation.y = rotY;
    palm.scale.setScalar(sc);

    const barkMesh = new THREE.Mesh(palmTrunkGeom.barkGeo, trunkWoodMat);
    const ringsMesh = new THREE.Mesh(palmTrunkGeom.ringsGeo, trunkCollarMat);
    palm.add(barkMesh, ringsMesh);

    const crown = new THREE.Group();
    crown.position.copy(palmTrunkGeom.crownLocalPos);
    palm.add(crown);

    // Cluster of 3 glossy harvestable coconuts hanging beneath the crown
    const coconutCluster = new THREE.Group();
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2 + 0.4;
      const nut = new THREE.Group();
      nut.position.set(Math.cos(ca) * 0.21, -0.1, Math.sin(ca) * 0.21);
      const body = new THREE.Mesh(
        cocoFruitGeo,
        c === 0 ? coconutShellMat : coconutHuskMat,
      );
      body.scale.set(0.95, 1.12, 0.95);
      const stemCap = new THREE.Mesh(cocoCapGeo, trunkWoodMat);
      stemCap.position.y = 0.17;
      nut.add(body, stemCap);
      coconutCluster.add(nut);
    }
    crown.add(coconutCluster);

    // 8 Lush Arching Tropical Palm Fronds
    for (let f = 0; f < 8; f++) {
      const fa = (f / 8) * Math.PI * 2 + (f % 2) * 0.14;
      const frondPivot = new THREE.Group();
      frondPivot.rotation.y = fa;
      const leafMat = f % 2 === 0 ? palmLeafMat : palmLeafLightMat;

      const segConfigs: [number, number, number, number, number][] = [
        [0.48, 0.16, 0.34, 1.48, 0.28],
        [1.04, 0.05, -0.22, 1.48, 0.25],
        [1.54, -0.28, -0.68, 1.28, 0.18],
      ];
      for (const [lx, ly, tiltZ, sLen, sWid] of segConfigs) {
        const blade = new THREE.Mesh(palmSegGeo, leafMat);
        blade.scale.set(sLen, 0.2, sWid * 3.25);
        blade.position.set(lx, ly, 0);
        blade.rotation.z = tiltZ;
        frondPivot.add(blade);
      }

      crown.add(frondPivot);
    }

    group.add(palm);
    colliders.push({ x: px, z: pz, radius: 0.44 * sc });

    const treeId = `coral-coconut-${idx}`;
    const handle: FruitTreeHandle = {
      id: treeId,
      fruitKind: 'coconut',
      x: px,
      y: gy,
      z: pz,
      radius: 0.46 * sc,
      plateau: 'lower',
      hasFruit: true,
      regrowAt: 0,
      harvest: (nowMs: number) => {
        if (!handle.hasFruit) return false;
        handle.hasFruit = false;
        handle.regrowAt = nowMs + 45000;
        coconutCluster.visible = false;
        return true;
      },
      updateRegrow: (nowMs: number) => {
        if (!handle.hasFruit && handle.regrowAt > 0 && nowMs >= handle.regrowAt) {
          handle.hasFruit = true;
          handle.regrowAt = 0;
          coconutCluster.visible = true;
        }
      },
    };

    fruitTrees.push(handle);
    animatedPalms.push({
      group: palm,
      phase: idx * 1.35,
      wobbleX: 0,
      wobbleZ: 0,
      handle,
    });
  });

  // Lush Sky-Island-Style Flowering Shrubs (Multi-Lobe Dome + Top Crown + 5-Petal Blossoms)
  const bushSpots: [number, number, number][] = [
    [-3.4, -4.5, 0.94],
    [-4.8, 1.4, 0.88],
    [1.8, -5.5, 0.9],
    [3.4, 4.9, 0.86],
    [-2.5, 5.0, 0.88],
    [-6.0, -0.8, 0.82],
  ];
  if (bushSpots.length > 0) {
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
    const bushBaseGeo = trackGeo(mergeClean(bushBaseParts));

    const bushTopGeo = trackGeo(new THREE.SphereGeometry(0.25, 10, 8));
    bushTopGeo.scale(1.1, 0.74, 1.05);
    bushTopGeo.translate(0.03, 0.49, 0.03);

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

    const bushPetalsGeo = trackGeo(mergeClean(bushPetalParts));
    const bushCentersGeo = trackGeo(mergeClean(bushCenterParts));

    const bushMainInst = new THREE.InstancedMesh(
      bushBaseGeo,
      trackMat(createToonMaterial('#FFFFFF')),
      bushSpots.length,
    );
    const bushTopInst = new THREE.InstancedMesh(
      bushTopGeo,
      trackMat(createToonMaterial('#FFFFFF')),
      bushSpots.length,
    );
    const bushPetalInst = new THREE.InstancedMesh(
      bushPetalsGeo,
      trackMat(createToonMaterial('#FFFFFF')),
      bushSpots.length,
    );
    const bushCenterInst = new THREE.InstancedMesh(
      bushCentersGeo,
      trackMat(createToonMaterial('#F5B82E')),
      bushSpots.length,
    );

    const tropDark = new THREE.Color('#2EBF4E');
    const tropMid = new THREE.Color('#42D65D');
    const tropLight = new THREE.Color('#74EF72');
    const bushBlossomColors = [
      new THREE.Color('#FFFDF5'),
      new THREE.Color('#FF6F9E'),
      new THREE.Color('#66D3FF'),
      new THREE.Color('#FFD166'),
    ];
    const bDummy = new THREE.Object3D();

    bushSpots.forEach(([bx, bz, bs], idx) => {
      const gy = getCoralSeabedHeight(bx, bz);
      bDummy.position.set(bx, gy - 0.02, bz);
      bDummy.rotation.set(0, idx * 1.4, 0);
      bDummy.scale.setScalar(bs);
      bDummy.updateMatrix();
      bushMainInst.setMatrixAt(idx, bDummy.matrix);
      bushTopInst.setMatrixAt(idx, bDummy.matrix);
      bushPetalInst.setMatrixAt(idx, bDummy.matrix);
      bushCenterInst.setMatrixAt(idx, bDummy.matrix);

      bushMainInst.setColorAt(idx, idx % 2 === 0 ? tropDark : tropMid);
      bushTopInst.setColorAt(idx, tropLight);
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

  // Cute Beach Shells & Coral Starfish resting on the warm beach sand
  const sandDecorSpots: [number, number, boolean][] = [
    [5.8, -2.8, false],
    [6.1, 2.7, true],
    [-7.1, 1.4, false],
    [-4.9, 6.1, true],
    [1.6, 7.2, false],
    [-1.9, -7.0, true],
  ];
  for (const [sx, sz, isStar] of sandDecorSpots) {
    const sy = getCoralSeabedHeight(sx, sz);
    if (isStar) {
      const star = new THREE.Group();
      star.position.set(sx, sy + 0.04, sz);
      for (let arm = 0; arm < 5; arm++) {
        const a = (arm / 5) * Math.PI * 2;
        const limb = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.055, 0.16, 4, 6)),
          sandStarMat,
        );
        limb.rotation.z = Math.PI / 2;
        limb.rotation.y = a;
        limb.position.set(Math.cos(a) * 0.09, 0, -Math.sin(a) * 0.09);
        star.add(limb);
      }
      group.add(star);
    } else {
      const shell = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.16, 8, 6)),
        sandShellMat,
      );
      shell.scale.set(1.2, 0.45, 1.0);
      shell.position.set(sx, sy + 0.04, sz);
      shell.rotation.y = sx + sz;
      group.add(shell);
    }
  }

  // ---------------------------------------------------------------------------
  // Cozy Tropical 2-Seat Picnic Blanket & Coconut Treats Table ("Thảm picnic 2 chỗ")
  // ---------------------------------------------------------------------------
  const CORAL_PICNIC_X = -0.8;
  const CORAL_PICNIC_Z = -0.6;
  const picnicY = getCoralSeabedHeight(CORAL_PICNIC_X, CORAL_PICNIC_Z);
  const picnicGroup = new THREE.Group();
  picnicGroup.position.set(CORAL_PICNIC_X, picnicY, CORAL_PICNIC_Z);

  const matCream = trackMat(createToonMaterial('#FFF8EC'));
  const matStripeCoral = trackMat(createToonMaterial('#FF8AA1'));
  const matTableWood = trackMat(createToonMaterial('#D99B5E'));
  const matTableLeg = trackMat(createToonMaterial('#9B6436'));
  const matPorcelain = trackMat(createToonMaterial('#FFFFFF'));
  const matCushion1 = trackMat(createToonMaterial('#F48C94'));
  const matCushion2 = trackMat(createToonMaterial('#38BDF8'));
  const matRimWhite = trackMat(createToonMaterial('#FFFDF8'));
  const matStrawCoral = trackMat(createToonMaterial('#FB7185'));
  const matFlanGold = trackMat(createToonMaterial('#FDE047'));
  const matCaramel = trackMat(createToonMaterial('#B45309'));

  // Tropical Coral-Gingham Picnic Mat
  const matBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.15, 0.032, 2.52)),
    matCream,
  );
  matBase.position.y = 0.016;
  picnicGroup.add(matBase);

  for (const offsetZ of [-0.9, -0.3, 0.3, 0.9]) {
    const stripeH = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.12, 0.036, 0.14)),
      matStripeCoral,
    );
    stripeH.position.set(0, 0.018, offsetZ);
    picnicGroup.add(stripeH);
  }
  for (const offsetX of [-0.72, -0.24, 0.24, 0.72]) {
    const stripeV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.036, 2.48)),
      matStripeCoral,
    );
    stripeV.position.set(offsetX, 0.018, 0);
    picnicGroup.add(stripeV);
  }

  // 2 Color-Matched Floor Cushions (Chỗ 1 North, Chỗ 2 South)
  const coralCushions: [number, number, THREE.Material][] = [
    [0, -0.86, matCushion1],
    [0, 0.86, matCushion2],
  ];
  for (const [cx, cz, cMat] of coralCushions) {
    const cushion = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.35, 0.075, 14)),
      cMat,
    );
    cushion.position.set(cx, 0.055, cz);
    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.28, 0.02, 6, 16)),
      matRimWhite,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, 0.09, cz);
    picnicGroup.add(cushion, rim);
  }

  // Low Wooden Table in Center with Fresh Coconut Drinks & Flan Plate
  const tableTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.52, 0.5, 0.06, 20)),
    matTableWood,
  );
  tableTop.position.y = 0.33;
  picnicGroup.add(tableTop);
  for (let l = 0; l < 4; l++) {
    const la = (l / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.034, 0.31, 8)),
      matTableLeg,
    );
    leg.position.set(Math.cos(la) * 0.33, 0.16, Math.sin(la) * 0.33);
    picnicGroup.add(leg);
  }

  // Center Coconut Flan Dessert Plate
  const plate = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.2, 0.16, 0.022, 16)),
    matPorcelain,
  );
  plate.position.set(0.04, 0.37, 0);
  const flanBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 14)),
    matFlanGold,
  );
  flanBody.position.set(0.04, 0.42, 0);
  const flanTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.12, 0.02, 14)),
    matCaramel,
  );
  flanTop.position.set(0.04, 0.465, 0);
  picnicGroup.add(plate, flanBody, flanTop);

  // 2 Fresh Coconut Drinks with Straws facing Seat 1 & Seat 2
  for (const [dx, dz] of [
    [-0.14, -0.27],
    [-0.14, 0.27],
  ]) {
    const cocoDrink = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.095, 10, 8)),
      coconutHuskMat,
    );
    cocoDrink.position.set(dx, 0.43, dz);
    const straw = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6)),
      matStrawCoral,
    );
    straw.position.set(dx + 0.02, 0.54, dz);
    straw.rotation.z = -0.28;
    picnicGroup.add(cocoDrink, straw);
  }

  group.add(picnicGroup);

  const coralPicnicSeats: PicnicSeatInfo[] = [
    {
      id: 0,
      label: 'Chỗ 1',
      color: '#F48C94',
      x: CORAL_PICNIC_X,
      y: picnicY + 0.05,
      z: CORAL_PICNIC_Z - 0.86,
      yaw: 0,
    },
    {
      id: 1,
      label: 'Chỗ 2',
      color: '#38BDF8',
      x: CORAL_PICNIC_X,
      y: picnicY + 0.05,
      z: CORAL_PICNIC_Z + 0.86,
      yaw: Math.PI,
    },
  ];

  // Smooth Light Sandstone Coastal Boulders (warm sunlit cream-sand)
  const shoreRockMat = trackMat(createToonMaterial('#E2D9C5'));
  const shoreRockSpots: [number, number, number][] = [
    [-7.3, -4.5, 0.72],
    [4.6, -7.1, 0.78],
    [5.1, 6.3, 0.68],
    [-6.5, 5.7, 0.74],
    [1.1, 7.9, 0.62],
  ];
  for (const [rx, rz, rSc] of shoreRockSpots) {
    const ry = getCoralSeabedHeight(rx, rz);
    const rk = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(rSc, 10, 8)), shoreRockMat);
    rk.scale.set(1.28, 0.62, 1.08);
    rk.position.set(rx, ry + rSc * 0.18, rz);
    rk.rotation.set(0.12, rx, 0.08);
    group.add(rk);
    colliders.push({ x: rx, z: rz, radius: rSc * 0.88 });
  }

  // ---------------------------------------------------------------------------
  // 3. Warm Honey-Wood Fishing Pier (East Shore +X) & Moored Cloud Boat
  // ---------------------------------------------------------------------------
  const pierGroup = new THREE.Group();
  const pierWoodMat = trackMat(createToonMaterial('#D4965A'));
  const pierPostMat = trackMat(createToonMaterial('#9B6436'));
  const pierLanternGlowMat = trackMat(
    createToonMaterial('#FFF0A6', { emissive: '#FFC947', emissiveIntensity: 0.95 }),
  );

  const plankCount = 18;
  for (let i = 0; i < plankCount; i++) {
    const px = 7.5 + i * 0.47;
    const plank = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.41, 0.1, 2.02)),
      pierWoodMat,
    );
    plank.position.set(px, PIER_DECK_Y - 0.05, 0);
    pierGroup.add(plank);
  }
  for (const railZ of [-0.92, 0.92]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.14, 0.14)), pierPostMat);
    beam.position.set(11.6, PIER_DECK_Y - 0.14, railZ);
    pierGroup.add(beam);
  }

  for (const px of [8.2, 11.2, 14.0, 15.6]) {
    for (const pz of [-0.94, 0.94]) {
      const seabedY = getCoralSeabedHeight(px, pz);
      const postH = PIER_DECK_Y + 0.55 - seabedY;
      const post = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.13, postH, 8)),
        pierPostMat,
      );
      post.position.set(px, seabedY + postH * 0.5, pz);
      pierGroup.add(post);

      if (px >= 15.4) {
        const cap = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.24)),
          pierLanternGlowMat,
        );
        cap.position.set(px, PIER_DECK_Y + 0.68, pz);
        pierGroup.add(cap);
        colliders.push({ x: px, z: pz, radius: 0.28 });
      }
    }
  }
  group.add(pierGroup);

  const cloudBoat = buildCloudBoat(
    group,
    17.6,
    -2.55,
    15.4,
    -0.5,
    () => PIER_DECK_Y - 0.22,
  );
  colliders.push({ x: 17.6, z: -2.55, radius: 1.55 });

  // Small Wooden Guide Signboard at the Dock Entrance ("Bảng hướng dẫn nhỏ ở bến thuyền")
  const DOCK_SIGN_X = 6.9;
  const DOCK_SIGN_Z = -1.65;
  const dockSignY = getCoralSeabedHeight(DOCK_SIGN_X, DOCK_SIGN_Z);
  const signGroup = new THREE.Group();
  signGroup.position.set(DOCK_SIGN_X, dockSignY - 0.03, DOCK_SIGN_Z);
  signGroup.rotation.y = -Math.PI * 0.34;
  const signPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 0.96, 8)),
    pierPostMat,
  );
  signPost.position.y = 0.48;
  const signBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.84, 0.52, 0.075)),
    pierWoodMat,
  );
  signBoard.position.y = 0.94;
  const signPaper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.72, 0.4, 0.082)),
    trackMat(createToonMaterial('#FFFDF7')),
  );
  signPaper.position.y = 0.94;
  const signRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.92, 0.07, 0.14)),
    trackMat(createToonMaterial('#0EA5E9')),
  );
  signRoof.position.y = 1.22;
  // Little decorative fish & pincer emblem bars on board
  const signStripeTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.05, 0.088)),
    trackMat(createToonMaterial('#0EA5E9')),
  );
  signStripeTop.position.set(0, 1.04, 0);
  const signStripeMid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.04, 0.088)),
    trackMat(createToonMaterial('#FB7185')),
  );
  signStripeMid.position.set(-0.04, 0.94, 0);
  const signStripeBot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.52, 0.04, 0.088)),
    trackMat(createToonMaterial('#22C55E')),
  );
  signStripeBot.position.set(0.02, 0.84, 0);
  signGroup.add(signPost, signBoard, signPaper, signRoof, signStripeTop, signStripeMid, signStripeBot);
  group.add(signGroup);
  colliders.push({ x: DOCK_SIGN_X, z: DOCK_SIGN_Z, radius: 0.34 });

  // ---------------------------------------------------------------------------
  // 4. Sparkling Crystal Turquoise Ocean Surface & Soft Beach Seafoam Ring (y = 0)
  // ---------------------------------------------------------------------------
  const waterTex = createWaterWaveTexture();
  waterTex.repeat.set(9, 9);
  disposableTexs.push(waterTex);
  const oceanGeo = trackGeo(new THREE.RingGeometry(6.8, 58.5, 84, 12));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: waterTex,
      color: '#7CF3FF',
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = CORAL_SURFACE_Y;
  group.add(oceanMesh);

  // Delicate white-aqua seafoam ring kissing the sunny sandy shoreline
  const foamGeo = trackGeo(new THREE.RingGeometry(8.35, 9.05, 64));
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#ECFEFF',
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const foamRing = new THREE.Mesh(foamGeo, foamMat);
  foamRing.position.y = CORAL_SURFACE_Y + 0.015;
  group.add(foamRing);

  // ---------------------------------------------------------------------------
  // 5. LONG CUNG — Luminous Crystal Dragon Palace Sanctuary (All Safely Underwater!)
  // ---------------------------------------------------------------------------
  const pearlIvoryMat = trackMat(createToonMaterial('#FFFDF8', { emissive: '#FFF5E1', emissiveIntensity: 0.16 }));
  const jadeTealMat = trackMat(createToonMaterial('#5EEAD4', { emissive: '#2DD4BF', emissiveIntensity: 0.22 }));
  const jadeRoofMat = trackMat(createToonMaterial('#38BDF8', { emissive: '#22D3EE', emissiveIntensity: 0.24 }));
  const rosePearlMat = trackMat(createToonMaterial('#FDA4AF', { emissive: '#FB7185', emissiveIntensity: 0.22 }));
  const palaceGoldMat = trackMat(createToonMaterial('#FDE047', { emissive: '#FBBF24', emissiveIntensity: 0.42 }));
  const sunPearlMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FFFBEB',
    }),
  );
  const pearlAuraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#A5F3FC',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  // Landmark A: Crystal Dragon Pearl Pavilion ("Cung Điện Long Cung") at (-18.5, -14.5)
  const palX = -18.5;
  const palZ = -14.5;
  const palY = getCoralSeabedHeight(palX, palZ);
  const palace = new THREE.Group();
  palace.position.set(palX, palY - 0.05, palZ);
  palace.scale.setScalar(0.88);

  // Circular stepped marble & jade plinth
  const baseTier = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.35, 4.75, 0.36, 24)),
    pearlIvoryMat,
  );
  baseTier.position.y = 0.18;
  const midTier = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.45, 3.75, 0.32, 24)),
    jadeTealMat,
  );
  midTier.position.y = 0.5;
  const goldTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.52, 0.075, 8, 32)),
    palaceGoldMat,
  );
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.y = 0.64;
  palace.add(baseTier, midTier, goldTrim);

  // 6 Graceful Ivory-Jade Columns (wide openings so player swims smoothly inside!)
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.26;
    const cx = Math.cos(ang) * 2.85;
    const cz = Math.sin(ang) * 2.85;
    const colMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 10)),
      pearlIvoryMat,
    );
    colMesh.position.set(cx, 1.72, cz);
    const colRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 10)),
      palaceGoldMat,
    );
    colRing.position.set(cx, 2.75, cz);
    palace.add(colMesh, colRing);
    underwaterColliders.push({ x: palX + cx * 0.88, z: palZ + cz * 0.88, radius: 0.38 });
  }

  // Double-tier Pagoda Sea-Jade Roof (Top sits around y ~ -2.3, completely underwater!)
  const lowerRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(3.75, 0.92, 6)),
    jadeRoofMat,
  );
  lowerRoof.position.y = 3.24;
  lowerRoof.rotation.y = 0.26;
  const upperRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.35, 0.85, 6)),
    rosePearlMat,
  );
  upperRoof.position.y = 3.85;
  upperRoof.rotation.y = 0.26;

  // Golden finial + Glowing Sun-Pearl Crown
  const crownSpire = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.2, 0.48, 8)),
    palaceGoldMat,
  );
  crownSpire.position.y = 4.35;
  const crownOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 12, 10)), sunPearlMat);
  crownOrb.position.y = 4.65;
  const crownAura = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.58, 12, 10)), pearlAuraMat);
  crownAura.position.y = 4.65;

  // 6 Upturned Eave Pearl Lanterns on roof corners
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.26;
    const eaveOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 6)), palaceGoldMat);
    eaveOrb.position.set(Math.cos(ang) * 3.55, 2.86, Math.sin(ang) * 3.55);
    palace.add(eaveOrb);
  }
  palace.add(lowerRoof, upperRoof, crownSpire, crownOrb, crownAura);

  // Centerpiece Giant Scallop Clam & Levitating Luminous Dragon Pearl inside Long Cung!
  const shrineShellBottom = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    rosePearlMat,
  );
  shrineShellBottom.rotation.x = Math.PI;
  shrineShellBottom.scale.set(1.2, 0.6, 1.05);
  shrineShellBottom.position.y = 1.02;
  const shrineShellBack = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.92, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    rosePearlMat,
  );
  shrineShellBack.rotation.x = -Math.PI * 0.36;
  shrineShellBack.scale.set(1.18, 0.58, 1.02);
  shrineShellBack.position.set(0, 1.38, -0.45);
  const shrinePearl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 14, 10)), sunPearlMat);
  shrinePearl.position.set(0, 1.45, 0);
  const shrinePearlAura = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.62, 12, 10)),
    pearlAuraMat,
  );
  shrinePearlAura.position.set(0, 1.45, 0);
  palace.add(shrineShellBottom, shrineShellBack, shrinePearl, shrinePearlAura);
  group.add(palace);

  // Landmark B: Luminous Jade-Coral Underwater Gate ("Cổng Ngọc Long Cung") at (-16.0, 12.0)
  // Kept strictly submerged (~3.4m tall on -5.2m seabed => top is at y = -1.8m, zero surface poke!)
  const gateX = -16.0;
  const gateZ = 12.0;
  const gateY = getCoralSeabedHeight(gateX, gateZ);
  const gateGroup = new THREE.Group();
  gateGroup.position.set(gateX, gateY - 0.05, gateZ);
  gateGroup.rotation.y = 0.65;

  for (const side of [-1, 1]) {
    const px = side * 2.15;
    const ped = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.45, 0.58, 0.45, 10)),
      pearlIvoryMat,
    );
    ped.position.set(px, 0.22, 0);

    const pillar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 2.75, 10)),
      jadeTealMat,
    );
    pillar.position.set(px, 1.7, 0);

    // Glowing pearl sea-lantern attached beside each gate pillar
    const lanternOrb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.24, 10, 8)),
      sunPearlMat,
    );
    lanternOrb.position.set(px, 3.2, 0);

    gateGroup.add(ped, pillar, lanternOrb);

    const wx = gateX + Math.cos(-0.65) * px;
    const wz = gateZ + Math.sin(-0.65) * px;
    underwaterColliders.push({ x: wx, z: wz, radius: 0.55 });
  }

  // Graceful double-beam pearl & rose-coral lintel
  const lowerBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.1, 0.24, 0.34)),
    pearlIvoryMat,
  );
  lowerBeam.position.set(0, 2.65, 0);
  const topBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.8, 0.32, 0.46)),
    rosePearlMat,
  );
  topBeam.position.set(0, 3.08, 0);
  const gateCrest = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.32, 1)),
    palaceGoldMat,
  );
  gateCrest.position.set(0, 3.45, 0);
  gateGroup.add(lowerBeam, topBeam, gateCrest);
  group.add(gateGroup);

  // Royal Pearl Path Lanterns guiding swimmers along the seabed from Gate to Pavilion
  const pathLanternSpots: [number, number][] = [
    [-16.8, 5.2],
    [-13.4, 4.4],
    [-17.6, -2.8],
    [-14.0, -3.8],
  ];
  for (const [lx, lz] of pathLanternSpots) {
    const ly = getCoralSeabedHeight(lx, lz);
    const lantern = new THREE.Group();
    lantern.position.set(lx, ly - 0.04, lz);
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.24, 8)),
      pearlIvoryMat,
    );
    base.position.y = 0.12;
    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.78, 8)),
      jadeTealMat,
    );
    stem.position.y = 0.58;
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.26, 0.18, 0.12, 8)),
      palaceGoldMat,
    );
    collar.position.y = 1.0;
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), sunPearlMat);
    orb.position.y = 1.22;
    const aura = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 8, 6)), pearlAuraMat);
    aura.position.y = 1.22;
    lantern.add(base, stem, collar, orb, aura);
    group.add(lantern);
    underwaterColliders.push({ x: lx, z: lz, radius: 0.38 });
  }

  // Soft Glowing Sun-Shafts (God Rays) descending from the surface
  const godRayMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#D8FFFF',
      transparent: true,
      opacity: 0.07,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const raySpots: [number, number, number, number][] = [
    [-18.5, -14.5, 2.8, 6.2],
    [-16.0, 12.0, 2.1, 5.8],
    [7.5, -15.5, 2.0, 6.0],
    [13.5, 12.0, 2.1, 6.0],
    [-4.5, 17.5, 2.0, 6.0],
    [20.0, -9.5, 2.2, 6.2],
    [-28.5, 4.0, 2.5, 6.8],
    [25.5, 22.0, 2.4, 6.8],
    [-12.0, -32.0, 2.6, 7.0],
    [32.0, -18.0, 2.4, 7.0],
  ];
  raySpots.forEach(([rx, rz, rad, h], idx) => {
    const ray = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rad * 0.45, rad * 1.35, h, 14, 1, true)),
      godRayMat,
    );
    ray.position.set(rx, -h * 0.5, rz);
    ray.rotation.set(0.12, idx * 0.7, -0.08);
    group.add(ray);
  });

  // ---------------------------------------------------------------------------
  // 6. Expansive Shimmering Coral Reef Gardens, Seagrass Meadows, Kelp Algae & Sea Life
  // ---------------------------------------------------------------------------
  const coralMats = [
    trackMat(createToonMaterial('#FF7597')),
    trackMat(createToonMaterial('#FFA96B')),
    trackMat(createToonMaterial('#C084FC')),
    trackMat(createToonMaterial('#2DD4BF')),
    trackMat(createToonMaterial('#F472B6')),
    trackMat(createToonMaterial('#FDE047')),
  ];
  const shimmerCoralMats = [
    trackMat(createToonMaterial('#FF85B3', { emissive: '#F43F5E', emissiveIntensity: 0.42 })),
    trackMat(createToonMaterial('#67E8F9', { emissive: '#06B6D4', emissiveIntensity: 0.42 })),
    trackMat(createToonMaterial('#FDE047', { emissive: '#F59E0B', emissiveIntensity: 0.4 })),
    trackMat(createToonMaterial('#D8B4FE', { emissive: '#A855F7', emissiveIntensity: 0.44 })),
  ];
  const brainCoralMat = trackMat(createToonMaterial('#86EFAC'));
  const anemoneGlowMat = trackMat(
    createToonMaterial('#FF99C8', { emissive: '#FF5C9D', emissiveIntensity: 0.58 }),
  );
  const seaLotusGlowMat = trackMat(
    createToonMaterial('#A5F3FC', { emissive: '#38BDF8', emissiveIntensity: 0.55 }),
  );
  const sparkleMoteMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FFFBEB',
      transparent: true,
      opacity: 0.9,
    }),
  );
  const kelpMat = trackMat(createToonMaterial('#34D399'));
  const kelpAquaMat = trackMat(createToonMaterial('#2DD4BF'));
  const seagrassMat = trackMat(createToonMaterial('#4ADE80'));
  const seagrassTealMat = trackMat(createToonMaterial('#10B981'));
  const reefRockMat = trackMat(createToonMaterial('#B6DDE0'));

  const swayKelps: { pivot: THREE.Group; phase: number; amp: number }[] = [];
  const sparkleOrbs: { mesh: THREE.Mesh; baseY: number; phase: number }[] = [];
  const breathingClams: { topShell: THREE.Mesh; pearl: THREE.Mesh; phase: number }[] = [];

  const hash = (n: number) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // ~156 Lush Rounded & Sparkling Coral Reefs spanning from shallow lagoon to wide outer reef (r=11.4..47.2)
  for (let i = 0; i < 156; i++) {
    const ang = hash(i * 3 + 1) * Math.PI * 2;
    const rad = 11.4 + hash(i * 3 + 2) * 35.8;
    const cx = Math.cos(ang) * rad;
    const cz = Math.sin(ang) * rad;
    // Keep pier corridor, Long Cung Pavilion interior, and Pearl Gate path open
    if (cx > 6.8 && cx < 18.5 && Math.abs(cz) < 2.8) continue;
    if (Math.hypot(cx - palX, cz - palZ) < 5.6) continue;
    if (Math.hypot(cx - gateX, cz - gateZ) < 3.5) continue;

    const fy = getCoralSeabedHeight(cx, cz);
    const coral = new THREE.Group();
    coral.position.set(cx, fy - 0.04, cz);
    const kind = i % 7;
    const isShimmering = i % 3 === 0;
    const mat = isShimmering
      ? shimmerCoralMats[i % shimmerCoralMats.length]
      : coralMats[i % coralMats.length];
    const scale = 0.78 + hash(i * 7 + 4) * 0.88;
    coral.scale.setScalar(scale);

    if (kind === 0) {
      // Smooth Rounded Staghorn Coral
      for (let b = 0; b < 5; b++) {
        const ba = (b / 5) * Math.PI * 2;
        const branch = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.11, 0.65 + (b % 2) * 0.24, 6, 8)),
          mat,
        );
        branch.position.set(Math.cos(ba) * 0.24, 0.38, Math.sin(ba) * 0.24);
        branch.rotation.set(Math.sin(ba) * 0.35, 0, -Math.cos(ba) * 0.35);
        coral.add(branch);
      }
    } else if (kind === 1) {
      // Layered Table Coral Plates
      for (let t = 0; t < 3; t++) {
        const plate = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.64 - t * 0.14, 0.5 - t * 0.12, 0.14, 12)),
          mat,
        );
        plate.position.set((t - 1) * 0.22, 0.2 + t * 0.22, (t % 2) * 0.14);
        coral.add(plate);
      }
    } else if (kind === 2) {
      // Brain Coral Cushion
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.54, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        i % 2 === 0 ? brainCoralMat : mat,
      );
      dome.scale.set(1.15, 0.82, 1.05);
      coral.add(dome);
    } else if (kind === 3) {
      // Pastel Organ-Pipe Sponges
      for (let p = 0; p < 4; p++) {
        const h = 0.52 + (p % 3) * 0.28;
        const tube = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.14, 0.12, h, 10)),
          mat,
        );
        tube.position.set((p - 1.5) * 0.2, h * 0.5, (p % 2 === 0 ? 1 : -1) * 0.12);
        coral.add(tube);
      }
    } else if (kind === 4) {
      // Glowing Sea Anemone Blossom
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.2, 10)), mat);
      base.position.y = 0.1;
      coral.add(base);
      for (let t = 0; t < 6; t++) {
        const ta = (t / 6) * Math.PI * 2;
        const tip = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.06, 0.3, 6, 8)), anemoneGlowMat);
        tip.position.set(Math.cos(ta) * 0.17, 0.32, Math.sin(ta) * 0.17);
        tip.rotation.set(Math.sin(ta) * 0.28, 0, -Math.cos(ta) * 0.28);
        coral.add(tip);
      }
    } else if (kind === 5) {
      // Sparkling Fan Coral Frond ("San hô quạt lấp lánh")
      coral.rotation.y = ang + 0.6;
      const fanStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 0.3, 7)), mat);
      fanStem.position.y = 0.14;
      coral.add(fanStem);
      for (let f = -2; f <= 2; f++) {
        const arm = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.26, 8, 6)),
          shimmerCoralMats[(i + f + 4) % shimmerCoralMats.length],
        );
        arm.scale.set(0.55, 1.48 - Math.abs(f) * 0.16, 0.14);
        arm.position.set(f * 0.17, 0.54 - Math.abs(f) * 0.05, 0);
        arm.rotation.z = -f * 0.24;
        coral.add(arm);
      }
    } else {
      // Bioluminescent Sea-Lotus Flower Cushion
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.22, 8, 6)),
          seaLotusGlowMat,
        );
        petal.scale.set(1.25, 0.32, 0.72);
        petal.position.set(Math.cos(pa) * 0.28, 0.18, Math.sin(pa) * 0.28);
        petal.rotation.y = -pa;
        petal.rotation.z = 0.28;
        coral.add(petal);
      }
      const centerOrb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.14, 8, 6)),
        palaceGoldMat,
      );
      centerOrb.position.y = 0.22;
      coral.add(centerOrb);
    }

    // Subtle floating crystal sparkle motes above shimmering reefs (non-interactive decor!)
    if (isShimmering && i % 2 === 0 && sparkleOrbs.length < 44) {
      const mote = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.075, 0)), sparkleMoteMat);
      const my = fy + 0.85 * scale + hash(i * 19) * 0.55;
      mote.position.set(cx, my, cz);
      group.add(mote);
      sparkleOrbs.push({ mesh: mote, baseY: my, phase: i * 1.1 });
    }

    group.add(coral);
  }

  // ~72 Dense Swaying Seagrass Tufts ("Cỏ biển") carpeting sandy lagoon & outer reef
  const grassBladeGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.58, 5));
  grassBladeGeo.translate(0, 0.29, 0);
  for (let i = 0; i < 72; i++) {
    const ang = hash(i * 13 + 7) * Math.PI * 2;
    const rad = 11.0 + hash(i * 13 + 11) * 34.5;
    const gx = Math.cos(ang) * rad;
    const gz = Math.sin(ang) * rad;
    if (gx > 6.5 && gx < 18.5 && Math.abs(gz) < 2.6) continue;
    if (Math.hypot(gx - palX, gz - palZ) < 5.2) continue;
    if (Math.hypot(gx - gateX, gz - gateZ) < 3.2) continue;

    const fy = getCoralSeabedHeight(gx, gz);
    if (fy > -0.8) continue;
    const tuft = new THREE.Group();
    tuft.position.set(gx, fy - 0.04, gz);
    const bladeCount = 5 + (i % 3);
    const gMat = i % 2 === 0 ? seagrassMat : seagrassTealMat;
    for (let b = 0; b < bladeCount; b++) {
      const ba = (b / bladeCount) * Math.PI * 2 + i * 0.3;
      const blade = new THREE.Mesh(grassBladeGeo, gMat);
      blade.position.set(Math.cos(ba) * 0.14, 0, Math.sin(ba) * 0.14);
      blade.rotation.set(Math.sin(ba) * 0.22, ba, -Math.cos(ba) * 0.22);
      blade.scale.set(0.85, 0.72 + (b % 3) * 0.28, 0.45);
      tuft.add(blade);
    }
    group.add(tuft);
    swayKelps.push({ pivot: tuft, phase: i * 0.7, amp: 0.14 });
  }

  // ~58 Tall Graceful Ribbon Kelp & Golden Pearl-Algae ("Các tảo biển")
  const kelpLeafGeo = trackGeo(new THREE.SphereGeometry(0.16, 8, 6));
  for (let i = 0; i < 58; i++) {
    const ang = hash(i * 11 + 5) * Math.PI * 2;
    const rad = 12.2 + hash(i * 11 + 9) * 34.0;
    const kx = Math.cos(ang) * rad;
    const kz = Math.sin(ang) * rad;
    if (kx > 6.5 && kx < 18.5 && Math.abs(kz) < 2.6) continue;
    if (Math.hypot(kx - palX, kz - palZ) < 5.0) continue;
    if (Math.hypot(kx - gateX, kz - gateZ) < 3.0) continue;

    const fy = getCoralSeabedHeight(kx, kz);
    const pivot = new THREE.Group();
    pivot.position.set(kx, fy - 0.05, kz);
    const blades = 3 + (i % 2);
    for (let b = 0; b < blades; b++) {
      const ba = (b / blades) * Math.PI * 2;
      const segs = 4 + (b % 3);
      const leafMat = b % 2 === 0 ? kelpMat : kelpAquaMat;
      for (let s = 0; s < segs; s++) {
        const seg = new THREE.Mesh(kelpLeafGeo, leafMat);
        seg.scale.set(0.75, 1.95, 0.34);
        seg.position.set(
          Math.cos(ba) * (0.14 + Math.sin(s * 0.7) * 0.07),
          0.26 + s * 0.44,
          Math.sin(ba) * (0.14 + Math.cos(s * 0.7) * 0.07),
        );
        seg.rotation.y = ba;
        seg.rotation.z = (s % 2 === 0 ? 1 : -1) * 0.14;
        pivot.add(seg);
      }
      if (b === 0) {
        const bud = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.09, 7, 5)),
          palaceGoldMat,
        );
        bud.position.set(Math.cos(ba) * 0.16, 0.32 + segs * 0.44, Math.sin(ba) * 0.16);
        pivot.add(bud);
      }
    }
    group.add(pivot);
    swayKelps.push({ pivot, phase: i * 0.9, amp: 0.11 + (i % 3) * 0.03 });
  }

  // 8 Breathing Giant Pearl Clams nestled along the coral reef
  const clamSpots: [number, number, number][] = [
    [-9.5, -13.5, 0.4],
    [10.2, -13.0, -0.8],
    [13.8, 9.8, 2.2],
    [-6.2, 14.8, 1.3],
    [-21.5, -3.5, 0.2],
    [26.5, 18.5, -1.6],
    [-27.0, 22.0, 0.9],
    [22.5, -26.0, 2.6],
  ];
  clamSpots.forEach(([cx, cz, ry], idx) => {
    const cy = getCoralSeabedHeight(cx, cz);
    const clam = new THREE.Group();
    clam.position.set(cx, cy + 0.05, cz);
    clam.rotation.y = ry;

    const bot = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.58, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)),
      rosePearlMat,
    );
    bot.rotation.x = Math.PI;
    bot.scale.set(1.2, 0.55, 1.0);
    bot.position.y = 0.22;

    const topShell = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.56, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)),
      pearlIvoryMat,
    );
    topShell.scale.set(1.18, 0.52, 0.98);
    topShell.position.set(0, 0.28, -0.18);

    const pearl = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.18, 10, 8)),
      sunPearlMat,
    );
    pearl.position.set(0, 0.28, 0.05);

    clam.add(bot, topShell, pearl);
    group.add(clam);
    breathingClams.push({ topShell, pearl, phase: idx * 1.4 });
  });

  // Smooth Light Seafoam-Limestone Reef Rocks across the wide seabed
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + 0.35;
    const rad = 14.5 + (i % 5) * 6.4;
    const rx = Math.cos(ang) * rad;
    const rz = Math.sin(ang) * rad;
    if (rx > 7 && rx < 18 && Math.abs(rz) < 2.6) continue;
    if (Math.hypot(rx - palX, rz - palZ) < 5.6) continue;
    if (Math.hypot(rx - gateX, rz - gateZ) < 3.6) continue;
    const ry = getCoralSeabedHeight(rx, rz);
    const rk = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.85, 10, 8)), reefRockMat);
    rk.scale.set(1.3, 0.65, 1.08);
    rk.position.set(rx, ry + 0.16, rz);
    rk.rotation.y = i;
    group.add(rk);
    underwaterColliders.push({ x: rx, z: rz, radius: 0.95 });
  }

  // Rising Pearl Bubble Streams across the wide reef
  const bubbleMat = trackMat(
    createToonMaterial('#ECFEFF', {
      transparent: true,
      opacity: 0.68,
      emissive: '#BAE6FD',
      emissiveIntensity: 0.48,
    }),
  );
  const bubbleGeo = trackGeo(new THREE.SphereGeometry(0.085, 7, 5));
  const bubbles: {
    mesh: THREE.Mesh;
    bx: number;
    bz: number;
    minY: number;
    speed: number;
    phase: number;
  }[] = [];
  for (let i = 0; i < 72; i++) {
    const ang = hash(i * 17 + 3) * Math.PI * 2;
    const rad = 10.5 + hash(i * 17 + 7) * 35.5;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;
    const minY = getCoralSeabedHeight(bx, bz) + 0.25;
    if (minY > -0.8) continue;
    const bMesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    const sc = 0.65 + (i % 4) * 0.32;
    bMesh.scale.setScalar(sc);
    bMesh.position.set(bx, minY, bz);
    group.add(bMesh);
    bubbles.push({
      mesh: bMesh,
      bx,
      bz,
      minY,
      speed: 0.65 + (i % 5) * 0.22,
      phase: hash(i * 23) * 10,
    });
  }

  // Ambient Colorful Schooling Reef Fish around Long Cung & Outer Coral Gardens
  const schoolColors = ['#FDE047', '#38BDF8', '#FF7597', '#4ADE80', '#FB923C'];
  const schoolMats = schoolColors.map((col) => trackMat(createToonMaterial(col)));
  const schoolFishGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 6));
  schoolFishGeo.scale(0.85, 0.95, 1.55);
  const schoolFish: {
    mesh: THREE.Mesh;
    cx: number;
    cz: number;
    radius: number;
    y: number;
    speed: number;
    phase: number;
  }[] = [];
  for (let i = 0; i < 42; i++) {
    const cluster = i % 7;
    const centers: [number, number][] = [
      [palX, palZ],
      [gateX, gateZ],
      [12.5, 11.5],
      [7.5, -16.0],
      [-28.0, 2.0],
      [26.0, 21.0],
      [-10.0, -32.0],
    ];
    const [cx, cz] = centers[cluster];
    const m = new THREE.Mesh(schoolFishGeo, schoolMats[i % schoolMats.length]);
    group.add(m);
    schoolFish.push({
      mesh: m,
      cx,
      cz,
      radius: 2.5 + (i % 5) * 0.6,
      y: -1.7 - (i % 4) * 0.65,
      speed: 0.55 + (i % 3) * 0.14,
      phase: (i / 42) * Math.PI * 2,
    });
  }

  // Reusable Bright Sky & Luminous Crystal-Aqua Long Cung Fog/Colors (Zero GC!)
  const surfaceBg = new THREE.Color('#94E2FF');
  const surfaceFog = new THREE.Fog('#D8F6FF', 70, 175);
  const underwaterBg = new THREE.Color('#2EBEE6');
  const underwaterFog = new THREE.FogExp2('#3FD0F2', 0.0115);
  let lastUnderwaterEnv: boolean | null = null;

  const applyCameraEnvironment = (targetScene: THREE.Scene, camY: number) => {
    const isCamUnderwater = camY < CORAL_SURFACE_Y - 0.04;
    if (lastUnderwaterEnv === isCamUnderwater) return;
    lastUnderwaterEnv = isCamUnderwater;

    if (isCamUnderwater) {
      targetScene.background = underwaterBg;
      targetScene.fog = underwaterFog;
      oceanMat.opacity = 0.45;
      godRayMat.opacity = 0.15;
      ambLight.intensity = 0.88;
      hemiLight.color.set('#B8FDFF');
      hemiLight.groundColor.set('#4CE0F0');
      hemiLight.intensity = 0.95;
      keyLight.color.set('#DDFDFF');
      keyLight.intensity = 0.9;
      rimLight.color.set('#A5F3FC');
      rimLight.intensity = 0.55;
    } else {
      targetScene.background = surfaceBg;
      targetScene.fog = surfaceFog;
      oceanMat.opacity = 0.58;
      godRayMat.opacity = 0.06;
      ambLight.intensity = 0.64;
      hemiLight.color.set('#FFFFFF');
      hemiLight.groundColor.set('#FFE6A8');
      hemiLight.intensity = 0.96;
      keyLight.color.set('#FFF6DC');
      keyLight.intensity = 1.06;
      rimLight.color.set('#C2F2FF');
      rimLight.intensity = 0.44;
    }
  };

  applyCameraEnvironment(scene, 5);

  const getGroundHeight = (x: number, z: number, currentY?: number): number => {
    if (isOnCoralPier(x, z)) {
      if (currentY !== undefined && currentY < PIER_DECK_Y - 0.45) {
        return getCoralSeabedHeight(x, z);
      }
      return PIER_DECK_Y;
    }
    return getCoralSeabedHeight(x, z);
  };

  const resolveCollision = (
    x: number,
    z: number,
    actorRadius = 0.42,
    currentY?: number,
    airHeight = 0,
    isDragonFlying = false,
  ): { x: number; z: number } => {
    let rx = x;
    let rz = z;

    if (!isDragonFlying && airHeight < 2.2) {
      if (currentY === undefined || currentY >= -0.45) {
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          const dx = rx - c.x;
          const dz = rz - c.z;
          const minDist = c.radius + actorRadius;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.001;
            const push = minDist - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          }
        }
      }

      if (currentY !== undefined && currentY < -1.2) {
        for (let i = 0; i < underwaterColliders.length; i++) {
          const c = underwaterColliders[i];
          const dx = rx - c.x;
          const dz = rz - c.z;
          const minDist = c.radius + actorRadius;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.001;
            const push = minDist - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          }
        }
      }
    }

    const r = Math.hypot(rx, rz);
    if (r > CORAL_MAX_RADIUS) {
      const s = CORAL_MAX_RADIUS / r;
      rx *= s;
      rz *= s;
    }

    return { x: rx, z: rz };
  };

  return {
    group,
    getGroundHeight,
    getSeabedHeight: getCoralSeabedHeight,
    resolveCollision,
    getSpawnPoint: () => ({
      x: 3.8,
      y: getCoralSeabedHeight(3.8, 1.2),
      z: 1.2,
    }),
    getCloudBoatAnchor: () => cloudBoat.anchor,
    getCloudBoatRayTargets: () => cloudBoat.rayTargets,
    getDockSignPos: () => ({ x: DOCK_SIGN_X, y: dockSignY, z: DOCK_SIGN_Z }),
    getPicnicSeats: () => coralPicnicSeats,
    getPicnicCenter: () => ({ x: CORAL_PICNIC_X, z: CORAL_PICNIC_Z }),
    getFruitTreeNodes: () => fruitTrees,
    harvestFruitTree: (id: string) => {
      const target = fruitTrees.find((t) => t.id === id);
      return target ? target.harvest(Date.now()) : false;
    },
    triggerHarvestHit: (id: string, dirX: number, dirZ: number) => {
      const palmItem = animatedPalms.find((p) => p.handle.id === id);
      if (!palmItem) return;
      palmItem.wobbleX = dirZ * 0.11;
      palmItem.wobbleZ = -dirX * 0.11;
    },
    applyCameraEnvironment,
    update: (elapsed: number, dt: number) => {
      cloudBoat.update(elapsed);

      for (let i = 0; i < sparkleOrbs.length; i++) {
        const sp = sparkleOrbs[i];
        sp.mesh.position.y = sp.baseY + Math.sin(elapsed * 2.4 + sp.phase) * 0.18;
        sp.mesh.rotation.y = elapsed * 2.0 + sp.phase;
        const s = 0.72 + Math.sin(elapsed * 3.8 + sp.phase) * 0.34;
        sp.mesh.scale.setScalar(s);
      }

      const nowMs = Date.now();
      for (let i = 0; i < animatedPalms.length; i++) {
        const p = animatedPalms[i];
        p.handle.updateRegrow(nowMs);
        p.wobbleX *= Math.pow(0.08, dt);
        p.wobbleZ *= Math.pow(0.08, dt);
        const breeze = Math.sin(elapsed * 1.15 + p.phase) * 0.018;
        p.group.rotation.x = breeze + p.wobbleX;
        p.group.rotation.z = Math.cos(elapsed * 0.9 + p.phase) * 0.015 + p.wobbleZ;
      }

      waterTex.offset.x = (elapsed * 0.032) % 1;
      waterTex.offset.y = (elapsed * 0.021) % 1;
      causticsTex.offset.x = (-elapsed * 0.025) % 1;
      causticsTex.offset.y = (elapsed * 0.018) % 1;

      oceanMesh.position.y = CORAL_SURFACE_Y + Math.sin(elapsed * 1.35) * 0.032;
      const foamPulse = 1 + Math.sin(elapsed * 1.45) * 0.022;
      foamRing.scale.set(foamPulse, 1, foamPulse);

      // Gentle levitation & pearl shimmer inside Long Cung Pavilion
      shrinePearl.position.y = 1.45 + Math.sin(elapsed * 2.1) * 0.1;
      shrinePearlAura.position.y = shrinePearl.position.y;
      shrinePearlAura.scale.setScalar(1 + Math.sin(elapsed * 2.6) * 0.12);
      crownAura.scale.setScalar(1 + Math.cos(elapsed * 2.0) * 0.1);
      gateCrest.rotation.y = elapsed * 0.9;

      for (let i = 0; i < breathingClams.length; i++) {
        const cl = breathingClams[i];
        const openAmt = 0.5 + 0.5 * Math.sin(elapsed * 0.95 + cl.phase);
        cl.topShell.rotation.x = -0.18 - openAmt * 0.52;
        cl.pearl.position.y = 0.28 + openAmt * 0.05;
      }

      for (let i = 0; i < swayKelps.length; i++) {
        const k = swayKelps[i];
        k.pivot.rotation.z = Math.sin(elapsed * 1.45 + k.phase) * k.amp;
        k.pivot.rotation.x = Math.cos(elapsed * 1.1 + k.phase) * (k.amp * 0.6);
      }

      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const span = Math.max(0.8, CORAL_SURFACE_Y - 0.18 - b.minY);
        const h = (elapsed * b.speed + b.phase) % span;
        b.mesh.position.set(
          b.bx + Math.sin(elapsed * 2.4 + b.phase) * 0.14,
          b.minY + h,
          b.bz + Math.cos(elapsed * 2.1 + b.phase) * 0.14,
        );
      }

      for (let i = 0; i < schoolFish.length; i++) {
        const sf = schoolFish[i];
        const ang = elapsed * sf.speed + sf.phase;
        const nx = sf.cx + Math.cos(ang) * sf.radius;
        const nz = sf.cz + Math.sin(ang) * sf.radius;
        sf.mesh.position.set(
          nx,
          sf.y + Math.sin(elapsed * 2.2 + sf.phase) * 0.18,
          nz,
        );
        sf.mesh.rotation.y = -ang;
      }
    },
    dispose: () => {
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      for (const t of disposableTexs) t.dispose();
      scene.remove(group);
    },
  };
}
