import * as THREE from 'three';

export type RenderMaterialMode =
  | 'toon'
  | 'lambert'
  | 'compat-shaded'
  | 'compat-basic';

export interface SurfaceMaterialOptions {
  side?: THREE.Side;
  transparent?: boolean;
  opacity?: number;
  emissive?: string | number;
  emissiveIntensity?: number;
  vertexColors?: boolean;
  map?: THREE.Texture;
  depthWrite?: boolean;
  polygonOffset?: boolean;
  polygonOffsetFactor?: number;
  polygonOffsetUnits?: number;
}

export type CompatSurfaceMaterial =
  | THREE.MeshToonMaterial
  | THREE.MeshLambertMaterial
  | THREE.MeshBasicMaterial;

let activeMaterialMode: RenderMaterialMode = 'toon';
let sharedToonGradient: THREE.DataTexture | null = null;
let sharedShadowTexture: THREE.CanvasTexture | null = null;

export function setRenderMaterialMode(mode: RenderMaterialMode): void {
  activeMaterialMode = mode;
}

export function getRenderMaterialMode(): RenderMaterialMode {
  return activeMaterialMode;
}

/**
 * Power-of-two (8x4) WebGL1 + WebGL2 safe 3-band warm cel gradient map (RGBAFormat).
 * Using POT dimensions avoids strict ES2/WebGL1 NPOT texture sampling returning (0,0,0).
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (sharedToonGradient) return sharedToonGradient;

  const width = 8;
  const height = 4;
  // 3 stepped cel bands mapped across 8 texels: shadow(210), mid(238), highlight(255)
  const rowSteps = [210, 210, 210, 238, 238, 238, 255, 255];
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const v = rowSteps[x];
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = v;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(
    data,
    width,
    height,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;

  sharedToonGradient = tex;
  return tex;
}

function resolveCompatColor(
  color: string | number,
  options?: SurfaceMaterialOptions,
): THREE.Color {
  const base = new THREE.Color(color);
  const emissiveIntensity = options?.emissiveIntensity ?? 0;
  if (options?.emissive !== undefined && emissiveIntensity > 0) {
    const em = new THREE.Color(options.emissive);
    base.lerp(em, Math.min(0.65, emissiveIntensity * 0.55));
  }
  return base;
}

/**
 * Ultra-compatible directional + hemisphere approximation injected into MeshBasicMaterial.
 * Uses zero GLSL structs, zero uniform arrays, zero normalMatrix, and zero texture sampling.
 */
function applyCompatShading(
  mat: THREE.MeshBasicMaterial,
  emissiveBoost: number,
): void {
  const minFloor = Math.min(0.98, 0.72 + emissiveBoost * 0.28);
  const floorStr = minFloor.toFixed(3);

  mat.customProgramCacheKey = () => `compat-shaded-v1-${floorStr}`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vCompatShade;`,
      )
      .replace(
        '#include <project_vertex>',
        `vec3 cwN = normal;
#ifdef USE_INSTANCING
cwN = (instanceMatrix * vec4(cwN, 0.0)).xyz;
#endif
cwN = (modelMatrix * vec4(cwN, 0.0)).xyz;
float cwLen = length(cwN);
vec3 cwUnit = cwLen > 0.001 ? (cwN / cwLen) : vec3(0.0, 1.0, 0.0);
float cwSun = clamp(dot(cwUnit, normalize(vec3(0.42, 0.78, 0.46))), 0.0, 1.0);
float cwHemi = cwUnit.y * 0.5 + 0.5;
vCompatShade = clamp(${floorStr} + cwHemi * 0.16 + cwSun * 0.18, ${floorStr}, 1.04);
#include <project_vertex>`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vCompatShade;`,
      )
      .replace(
        'reflectedLight.indirectDiffuse *= diffuseColor.rgb;',
        'reflectedLight.indirectDiffuse *= diffuseColor.rgb * vCompatShade;',
      );
  };
}

export function createProbeMaterialForMode(
  mode: RenderMaterialMode,
  color: string | number,
  options?: SurfaceMaterialOptions,
): CompatSurfaceMaterial {
  const side = options?.side ?? THREE.FrontSide;
  const transparent = options?.transparent ?? false;
  const opacity = options?.opacity ?? 1;
  const vertexColors = options?.vertexColors ?? false;
  const depthWrite = options?.depthWrite ?? true;
  const polygonOffset = options?.polygonOffset ?? false;
  const polygonOffsetFactor = options?.polygonOffsetFactor ?? 0;
  const polygonOffsetUnits = options?.polygonOffsetUnits ?? 0;

  if (mode === 'toon') {
    return new THREE.MeshToonMaterial({
      color,
      gradientMap: getToonGradientMap(),
      side,
      transparent,
      opacity,
      vertexColors,
      map: options?.map,
      depthWrite,
      polygonOffset,
      polygonOffsetFactor,
      polygonOffsetUnits,
      emissive:
        options?.emissive !== undefined
          ? new THREE.Color(options.emissive)
          : new THREE.Color(0x000000),
      emissiveIntensity: options?.emissiveIntensity ?? 0,
    });
  }

  if (mode === 'lambert') {
    return new THREE.MeshLambertMaterial({
      color,
      side,
      transparent,
      opacity,
      vertexColors,
      map: options?.map,
      depthWrite,
      polygonOffset,
      polygonOffsetFactor,
      polygonOffsetUnits,
      emissive:
        options?.emissive !== undefined
          ? new THREE.Color(options.emissive)
          : new THREE.Color(0x000000),
      emissiveIntensity: options?.emissiveIntensity ?? 0,
    });
  }

  const compatColor = resolveCompatColor(color, options);
  const basic = new THREE.MeshBasicMaterial({
    color: compatColor,
    side,
    transparent,
    opacity,
    vertexColors,
    map: options?.map,
    depthWrite,
    polygonOffset,
    polygonOffsetFactor,
    polygonOffsetUnits,
  });

  if (mode === 'compat-shaded') {
    const emissiveBoost =
      options?.emissive !== undefined ? (options.emissiveIntensity ?? 0) : 0;
    applyCompatShading(basic, emissiveBoost);
  }

  return basic;
}

export function createToonMaterial(
  color: string | number,
  options?: SurfaceMaterialOptions,
): CompatSurfaceMaterial {
  return createProbeMaterialForMode(activeMaterialMode, color, options);
}

export function createLambertMaterial(
  color: string | number,
  options?: SurfaceMaterialOptions,
): CompatSurfaceMaterial {
  const mode: RenderMaterialMode =
    activeMaterialMode === 'toon' ? 'lambert' : activeMaterialMode;
  return createProbeMaterialForMode(mode, color, options);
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
