import * as THREE from 'three';
import {
  createProbeMaterialForMode,
  getRenderMaterialMode,
  RenderMaterialMode,
  setRenderMaterialMode,
} from './materials';

export interface RendererInitResult {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  isWebGL2: boolean;
  isSoftwareGl: boolean;
  rendererLabel: string;
  materialMode: RenderMaterialMode;
}

interface ContextCandidate {
  kind: 'webgl2' | 'webgl' | 'experimental-webgl';
  attrs: WebGLContextAttributes;
}

let hasProbedMaterialMode = false;

export function isConstrainedLegacyDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  const ua = nav.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isOldAndroidUa = /Android [4-9]\./i.test(ua);
  const lowMem =
    typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2;
  const androidMissingMem = isAndroid && typeof nav.deviceMemory !== 'number';
  const lowCores =
    typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
  return lowMem || isOldAndroidUa || androidMissingMem || (isAndroid && lowCores);
}

function isLegacyGpuLabel(label: string): boolean {
  return /Mali-4|Mali-T|Adreno \(TM\) 3|Adreno \(TM\) 4|PowerVR|Vivante|VideoCore|Tegra|GC1000|GC2000/i.test(
    label,
  );
}

function hasFragmentHighFloat(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
): boolean {
  try {
    const fmt = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    return Boolean(fmt && fmt.precision > 0);
  } catch {
    return false;
  }
}

function createFreshCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.touchAction = 'none';
  return canvas;
}

function inspectRendererInfo(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  isWebGL2: boolean,
): { isSoftwareGl: boolean; rendererLabel: string } {
  let rendererLabel = isWebGL2 ? 'WebGL2' : 'WebGL1';
  let isSoftwareGl = false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const raw = gl.getParameter(param);
    if (raw) {
      rendererLabel = String(raw);
    }
    isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererLabel,
    );
  } catch {
    // Some Android WebView / privacy browsers restrict debug_renderer_info
  }
  return { isSoftwareGl, rendererLabel };
}

/**
 * Renders tiny white standard + instanced quads offscreen under full scene lighting
 * and checks actual pixels to verify that lit shaders don't output black (0,0,0) on
 * legacy mobile OpenGL ES drivers. Automatically steps down to a safe material tier.
 */
export function probeAndSelectMaterialMode(
  renderer: THREE.WebGLRenderer,
): RenderMaterialMode {
  const ladder: RenderMaterialMode[] = [
    'toon',
    'lambert',
    'compat-shaded',
    'compat-basic',
  ];

  const prevTarget = renderer.getRenderTarget();
  const prevClearColor = new THREE.Color();
  renderer.getClearColor(prevClearColor);
  const prevClearAlpha = renderer.getClearAlpha();

  const rt = new THREE.WebGLRenderTarget(8, 4, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  });

  const probeScene = new THREE.Scene();
  probeScene.add(new THREE.AmbientLight('#FFFFFF', 0.6));
  probeScene.add(new THREE.HemisphereLight('#FFFFFF', '#FFFFFF', 1.0));
  const dir = new THREE.DirectionalLight('#FFFFFF', 1.0);
  dir.position.set(0, 0, 5);
  probeScene.add(dir);

  const probeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  probeCam.position.set(0, 0, 2);
  probeCam.lookAt(0, 0, 0);

  // Left quad: vertex-colored regular Mesh (tests terrain-style vertexColors path)
  const leftGeo = new THREE.PlaneGeometry(0.9, 1.8);
  const posCount = leftGeo.attributes.position.count;
  const whiteVerts = new Float32Array(posCount * 3);
  whiteVerts.fill(1);
  leftGeo.setAttribute('color', new THREE.BufferAttribute(whiteVerts, 3));

  // Right quad: InstancedMesh (tests USE_INSTANCING path used by grass/flowers/pebbles)
  const rightGeo = new THREE.PlaneGeometry(0.9, 1.8);

  const pxLeft = new Uint8Array(4);
  const pxRight = new Uint8Array(4);
  let chosen: RenderMaterialMode = 'compat-basic';

  try {
    for (const mode of ladder) {
      const matLeft = createProbeMaterialForMode(mode, '#FFFFFF', {
        vertexColors: true,
      });
      const matRight = createProbeMaterialForMode(mode, '#FFFFFF');

      const meshLeft = new THREE.Mesh(leftGeo, matLeft);
      meshLeft.position.set(-0.5, 0, 0);

      const meshRight = new THREE.InstancedMesh(rightGeo, matRight, 1);
      const idMat = new THREE.Matrix4().makeTranslation(0.5, 0, 0);
      meshRight.setMatrixAt(0, idMat);
      meshRight.instanceMatrix.needsUpdate = true;

      probeScene.add(meshLeft, meshRight);

      let leftOk = false;
      let rightOk = false;

      try {
        renderer.setRenderTarget(rt);
        renderer.setClearColor(0x000000, 1);
        renderer.clear(true, true, false);
        renderer.render(probeScene, probeCam);
        renderer.readRenderTargetPixels(rt, 1, 1, 1, 1, pxLeft);
        renderer.readRenderTargetPixels(rt, 6, 1, 1, 1, pxRight);

        if (pxLeft[3] < 200 || pxRight[3] < 200) {
          // FBO readback unsupported/incomplete on some legacy drivers — verify via default framebuffer
          const gl = renderer.getContext();
          const dw = gl.drawingBufferWidth;
          const dh = gl.drawingBufferHeight;
          renderer.setRenderTarget(null);
          renderer.setClearColor(0x000000, 1);
          renderer.clear(true, true, false);
          renderer.render(probeScene, probeCam);
          gl.readPixels(
            Math.max(0, Math.floor(dw * 0.25)),
            Math.max(0, Math.floor(dh * 0.5)),
            1,
            1,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            pxLeft,
          );
          gl.readPixels(
            Math.max(0, Math.floor(dw * 0.75)),
            Math.max(0, Math.floor(dh * 0.5)),
            1,
            1,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            pxRight,
          );
          renderer.clear(true, true, false);
        }

        leftOk = pxLeft[0] >= 80 && pxLeft[1] >= 80 && pxLeft[2] >= 80;
        rightOk = pxRight[0] >= 80 && pxRight[1] >= 80 && pxRight[2] >= 80;
      } catch {
        leftOk = false;
        rightOk = false;
      }

      probeScene.remove(meshLeft, meshRight);
      matLeft.dispose();
      matRight.dispose();

      if (leftOk && rightOk) {
        chosen = mode;
        break;
      }
    }
  } finally {
    leftGeo.dispose();
    rightGeo.dispose();
    rt.dispose();
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClearColor, prevClearAlpha);
  }

  setRenderMaterialMode(chosen);
  hasProbedMaterialMode = true;
  return chosen;
}

export function ensureRendererMaterialMode(
  renderer: THREE.WebGLRenderer,
): RenderMaterialMode {
  if (hasProbedMaterialMode) {
    return getRenderMaterialMode();
  }
  return probeAndSelectMaterialMode(renderer);
}

export function configureRendererToneMapping(
  renderer: THREE.WebGLRenderer,
  isWebGL2: boolean,
  isSoftwareGl: boolean,
  rendererLabel: string,
): boolean {
  const gl = renderer.getContext();
  const hasHighp = hasFragmentHighFloat(gl);
  const useSafeToneMapping =
    !isWebGL2 ||
    !hasHighp ||
    isSoftwareGl ||
    isLegacyGpuLabel(rendererLabel) ||
    isConstrainedLegacyDevice();

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (useSafeToneMapping) {
    // Avoid ACESFilmicToneMapping fp16 underflow on mediump-only ES2/WebGL1 GPUs
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
  } else {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
  }
  return useSafeToneMapping;
}

export function createCompatibleRenderer(
  container: HTMLElement,
): RendererInitResult {
  const isConstrained = isConstrainedLegacyDevice();

  // Progressive fallback ladder:
  // 1) Never create a throwaway probe context beforehand (prevents Android 10 GPU slot exhaustion).
  // 2) Always create a fresh <canvas> per tier (prevents poisoned canvas after failed webgl2 lookup).
  // 3) Always pass failIfMajorPerformanceCaveat: false so older Android GPUs / WebView never block WebGL1.
  const candidates: ContextCandidate[] = [
    {
      kind: 'webgl2',
      attrs: {
        antialias: !isConstrained,
        alpha: false,
        powerPreference: isConstrained ? 'default' : 'high-performance',
        failIfMajorPerformanceCaveat: false,
        preserveDrawingBuffer: false,
        stencil: false,
        depth: true,
      },
    },
    {
      kind: 'webgl',
      attrs: {
        antialias: false,
        alpha: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
        preserveDrawingBuffer: false,
        stencil: false,
        depth: true,
      },
    },
    {
      kind: 'webgl',
      // Minimal default EGL attributes for picky Android / WebView / APK drivers
      attrs: {
        failIfMajorPerformanceCaveat: false,
      },
    },
    {
      kind: 'experimental-webgl',
      attrs: {
        failIfMajorPerformanceCaveat: false,
      },
    },
  ];

  let renderer: THREE.WebGLRenderer | null = null;
  let activeCanvas: HTMLCanvasElement | null = null;
  let activeWebGL2 = false;
  let isSoftwareGl = false;
  let rendererLabel = 'WebGL';
  let lastError = '';

  for (const candidate of candidates) {
    const canvas = createFreshCanvas();
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;

    try {
      gl = canvas.getContext(candidate.kind, candidate.attrs) as
        | WebGLRenderingContext
        | WebGL2RenderingContext
        | null;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      gl = null;
    }

    if (!gl) continue;

    try {
      const isWebGL2 =
        candidate.kind === 'webgl2' &&
        typeof WebGL2RenderingContext !== 'undefined' &&
        gl instanceof WebGL2RenderingContext;

      const info = inspectRendererInfo(gl, isWebGL2);
      const created = new THREE.WebGLRenderer({
        canvas,
        context: gl,
        antialias: Boolean(candidate.attrs.antialias) && !info.isSoftwareGl,
        powerPreference: candidate.attrs.powerPreference ?? 'default',
        failIfMajorPerformanceCaveat: false,
      });

      renderer = created;
      activeCanvas = canvas;
      activeWebGL2 = isWebGL2;
      isSoftwareGl = info.isSoftwareGl;
      rendererLabel = info.rendererLabel;
      break;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      try {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // ignore
      }
      renderer = null;
    }
  }

  // Final safety net: Three.js built-in WebGL1Renderer on a clean canvas
  if (!renderer) {
    const fallbackCanvas = createFreshCanvas();
    try {
      const WebGL1Ctor = (
        THREE as unknown as {
          WebGL1Renderer?: new (
            params?: THREE.WebGLRendererParameters,
          ) => THREE.WebGLRenderer;
        }
      ).WebGL1Renderer;

      if (WebGL1Ctor) {
        renderer = new WebGL1Ctor({
          canvas: fallbackCanvas,
          antialias: false,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        });
        activeCanvas = fallbackCanvas;
        activeWebGL2 = false;
        const info = inspectRendererInfo(renderer.getContext(), false);
        isSoftwareGl = info.isSoftwareGl;
        rendererLabel = info.rendererLabel;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      renderer = null;
    }
  }

  if (!renderer || !activeCanvas) {
    throw new Error(
      `Không thể khởi tạo đồ họa WebGL1/WebGL2 trên trình duyệt này.${lastError ? ` (${lastError})` : ''}`,
    );
  }

  // Cap DPR cleanly across PC high-DPI & mobile/legacy screens so framebuffers stay fast
  const rawDpr = window.devicePixelRatio || 1;
  const viewW = container.clientWidth || window.innerWidth;
  const dpr = isSoftwareGl || isConstrained || isLegacyGpuLabel(rendererLabel)
    ? 1
    : viewW >= 1440
      ? Math.min(rawDpr, 1.15)
      : Math.min(rawDpr, 1.25);

  renderer.setPixelRatio(dpr);
  renderer.setSize(
    container.clientWidth || window.innerWidth,
    container.clientHeight || window.innerHeight,
    false,
  );
  configureRendererToneMapping(
    renderer,
    activeWebGL2,
    isSoftwareGl,
    rendererLabel,
  );

  // Use lightweight blob shadows on the character instead of heavy ShadowMap passes
  // for consistent smooth FPS even on legacy Android devices.
  renderer.shadowMap.enabled = false;

  // Probe actual lit-shader pixel output BEFORE world meshes/materials are created
  const materialMode = probeAndSelectMaterialMode(renderer);

  container.appendChild(activeCanvas);

  return {
    renderer,
    canvas: activeCanvas,
    isWebGL2: activeWebGL2,
    isSoftwareGl,
    rendererLabel,
    materialMode,
  };
}
