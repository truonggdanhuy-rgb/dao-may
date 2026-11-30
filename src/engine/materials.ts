import * as THREE from 'three';

let sharedToonGradient: THREE.DataTexture | null = null;
let sharedShadowTexture: THREE.CanvasTexture | null = null;

/**
 * WebGL1 + WebGL2 safe 3-band bright, warm cel gradient map (RGBAFormat).
 * High shadow floor (210) keeps white fur crisp & clean instead of muddy grey.
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (sharedToonGradient) return sharedToonGradient;

  const steps = [210, 238, 255];
  const data = new Uint8Array(steps.length * 4);
  for (let i = 0; i < steps.length; i++) {
    const v = steps[i];
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }

  const tex = new THREE.DataTexture(
    data,
    steps.length,
    1,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  sharedToonGradient = tex;
  return tex;
}

export function createToonMaterial(
  color: string | number,
  options?: {
    side?: THREE.Side;
    transparent?: boolean;
    opacity?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    vertexColors?: boolean;
  },
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    side: options?.side ?? THREE.FrontSide,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
    vertexColors: options?.vertexColors ?? false,
    emissive: options?.emissive
      ? new THREE.Color(options.emissive)
      : new THREE.Color(0x000000),
    emissiveIntensity: options?.emissiveIntensity ?? 0,
  });
}

export function getBlobShadowTexture(): THREE.CanvasTexture {
  if (sharedShadowTexture) return sharedShadowTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(54, 42, 32, 0.36)');
    grad.addColorStop(0.55, 'rgba(54, 42, 32, 0.16)');
    grad.addColorStop(1, 'rgba(54, 42, 32, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  sharedShadowTexture = tex;
  return tex;
}

export function disposeSharedMaterialResources() {
  sharedToonGradient?.dispose();
  sharedToonGradient = null;
  sharedShadowTexture?.dispose();
  sharedShadowTexture = null;
}
