import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PaintPattern } from '../types/furniture';

const _textureCache = new Map<string, THREE.CanvasTexture>();
const _clayMatPool = new Map<string, THREE.MeshStandardMaterial>();
const _glossyClayMatPool = new Map<string, THREE.MeshStandardMaterial>();

function getOrBuildCachedTexture(
  key: string,
  build: () => THREE.CanvasTexture,
  repX?: number,
  repY?: number,
): THREE.CanvasTexture {
  let base = _textureCache.get(key);
  if (!base) {
    base = build();
    base.userData = { ...base.userData, sharedCache: true };
    _textureCache.set(key, base);
  }
  const rx = repX ?? base.repeat.x;
  const ry = repY ?? base.repeat.y;
  if (rx === base.repeat.x && ry === base.repeat.y) {
    return base;
  }
  const repKey = `${key}|r:${rx}x${ry}`;
  let variant = _textureCache.get(repKey);
  if (!variant) {
    variant = base.clone();
    variant.repeat.set(rx, ry);
    variant.needsUpdate = true;
    variant.userData = { ...variant.userData, sharedCache: true };
    _textureCache.set(repKey, variant);
  }
  return variant;
}

export function createWoodPlankTexture(
  base = '#CC965E',
  seam = '#9E6C3B',
  repX = 3,
  repY = 3,
): THREE.CanvasTexture {
  return getOrBuildCachedTexture(
    `wood_plank:${base}:${seam}`,
    () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8; i++) {
        const y = i * 32;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(90,55,25,0.05)';
        ctx.fillRect(0, y, 256, 32);
        ctx.fillStyle = seam;
        ctx.fillRect(0, y, 256, 2);
        const jointX = ((i * 89 + 40) % 210) + 20;
        ctx.fillRect(jointX, y, 2, 32);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      return tex;
    },
    repX,
    repY,
  );
}

export function createCheckerFloorTexture(a = '#5B4D84', b = '#453969'): THREE.CanvasTexture {
  return getOrBuildCachedTexture(`checker_floor:${a}:${b}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const size = 32;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? a : b;
        ctx.fillRect(c * size, r * size, size, size);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  });
}

export function createPaintPatternTexture(
  pattern: PaintPattern,
  primary: string,
  secondary: string,
  repX = 3,
  repY = 3,
): THREE.CanvasTexture {
  if (pattern === 'wood_plank') {
    const base = createWoodPlankTexture(primary, secondary);
    if (repX === 3 && repY === 3) return base;
    const cloned = base.clone();
    cloned.repeat.set(repX, repY);
    cloned.needsUpdate = true;
    return cloned;
  }
  if (pattern === 'checker_tile') {
    const base = createCheckerFloorTexture(primary, secondary);
    if (repX === 3 && repY === 3) return base;
    const cloned = base.clone();
    cloned.repeat.set(repX, repY);
    cloned.needsUpdate = true;
    return cloned;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'terrazzo') {
    const chips = [secondary, '#E5989B', '#7FB3A8', '#E9C46A', '#A89F91'];
    let s = 0x3a91c25;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 85; i++) {
      const cx = rnd() * 256;
      const cy = rnd() * 256;
      const r = 4 + rnd() * 7;
      ctx.fillStyle = chips[i % chips.length];
      ctx.beginPath();
      ctx.moveTo(cx + r, cy);
      ctx.lineTo(cx + r * 0.2, cy + r * 0.9);
      ctx.lineTo(cx - r * 0.85, cy + r * 0.35);
      ctx.lineTo(cx - r * 0.4, cy - r * 0.8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'stripes') {
    ctx.fillStyle = secondary;
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x, 0, 14, 256);
    }
  } else if (pattern === 'polka_dot') {
    ctx.fillStyle = secondary;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const cx = col * 64 + (row % 2 === 0 ? 16 : 48);
        const cy = row * 64 + 32;
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'matte_wainscot') {
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 184, 256, 72);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 182, 256, 6);
    ctx.strokeStyle = 'rgba(110,85,60,0.14)';
    ctx.lineWidth = 3;
    for (let x = 14; x < 256; x += 64) {
      ctx.strokeRect(x, 196, 36, 44);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  return tex;
}

export function clayMat(
  color: string | number,
  roughness = 0.68,
  metalness = 0.04,
): THREE.MeshStandardMaterial {
  const key = `${String(color)}|${roughness.toFixed(2)}|${metalness.toFixed(2)}`;
  let m = _clayMatPool.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
    });
    m.userData.pooled = true;
    _clayMatPool.set(key, m);
  }
  return m;
}

export function glossyClayMat(color: string | number, roughness = 0.28): THREE.MeshStandardMaterial {
  const r = Math.max(0.08, roughness * 0.72);
  const key = `${String(color)}|${r.toFixed(2)}`;
  let m = _glossyClayMatPool.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: r,
      metalness: 0.08,
      envMapIntensity: 0.9,
    });
    m.userData.pooled = true;
    _glossyClayMatPool.set(key, m);
  }
  return m;
}

export function mergeStaticGroupByMaterial(
  root: THREE.Object3D,
  skipSet?: Set<THREE.Object3D>,
): void {
  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();

  const shouldSkip = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (skipSet?.has(cur)) return true;
      if (cur === root) break;
      cur = cur.parent;
    }
    return false;
  };

  interface BatchItem {
    mesh: THREE.Mesh;
    material: THREE.Material;
    hasNormal: boolean;
    hasUv: boolean;
    hasColor: boolean;
    castShadow: boolean;
    receiveShadow: boolean;
    renderOrder: number;
  }

  const buckets = new Map<string, BatchItem[]>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) return;
    if (!mesh.visible || shouldSkip(mesh)) return;
    if (mesh.userData?.kind === 'ground') return;
    const mat = mesh.material;
    if (!mat || Array.isArray(mat) || mat.visible === false) return;
    const geo = mesh.geometry;
    if (!geo || !geo.attributes.position) return;

    const hasNormal = Boolean(geo.attributes.normal);
    const hasUv = Boolean(geo.attributes.uv);
    const hasColor = Boolean(geo.attributes.color);
    const key = `${mat.uuid}|n:${hasNormal ? 1 : 0}|u:${hasUv ? 1 : 0}|c:${hasColor ? 1 : 0}|cs:${mesh.castShadow ? 1 : 0}|rs:${mesh.receiveShadow ? 1 : 0}|ro:${mesh.renderOrder}`;

    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push({
      mesh,
      material: mat,
      hasNormal,
      hasUv,
      hasColor,
      castShadow: mesh.castShadow,
      receiveShadow: mesh.receiveShadow,
      renderOrder: mesh.renderOrder,
    });
  });

  const relMat = new THREE.Matrix4();
  const toMergeReplace: {
    merged: THREE.Mesh;
    sources: THREE.Mesh[];
  }[] = [];

  buckets.forEach((items) => {
    if (items.length < 2) {
      if (items.length === 1) {
        items[0].mesh.geometry.computeBoundingSphere();
      }
      return;
    }

    const prepared: THREE.BufferGeometry[] = [];
    for (const item of items) {
      const raw = item.mesh.geometry;
      const g = raw.index ? raw.toNonIndexed() : raw.clone();
      if (g.attributes.tangent) g.deleteAttribute('tangent');
      for (const attrName of Object.keys(g.attributes)) {
        if (
          attrName !== 'position' &&
          attrName !== 'normal' &&
          attrName !== 'uv' &&
          attrName !== 'color'
        ) {
          g.deleteAttribute(attrName);
        }
      }
      relMat.multiplyMatrices(invRoot, item.mesh.matrixWorld);
      g.applyMatrix4(relMat);
      prepared.push(g);
    }

    const mergedGeo = mergeGeometries(prepared, false);
    prepared.forEach((g) => g.dispose());
    if (mergedGeo) {
      mergedGeo.computeBoundingSphere();
      const first = items[0];
      const mergedMesh = new THREE.Mesh(mergedGeo, first.material);
      mergedMesh.castShadow = first.castShadow;
      mergedMesh.receiveShadow = first.receiveShadow;
      mergedMesh.renderOrder = first.renderOrder;
      mergedMesh.frustumCulled = true;
      toMergeReplace.push({
        merged: mergedMesh,
        sources: items.map((it) => it.mesh),
      });
    }
  });

  for (const entry of toMergeReplace) {
    for (const src of entry.sources) {
      src.parent?.remove(src);
      src.geometry.dispose();
    }
    root.add(entry.merged);
  }
}
