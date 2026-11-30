import * as THREE from 'three';

export interface RendererInitResult {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  isWebGL2: boolean;
  isSoftwareGl: boolean;
  rendererLabel: string;
}

interface ContextCandidate {
  kind: 'webgl2' | 'webgl' | 'experimental-webgl';
  attrs: WebGLContextAttributes;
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

export function createCompatibleRenderer(
  container: HTMLElement,
): RendererInitResult {
  const isLowMemoryDevice =
    typeof navigator !== 'undefined' &&
    'deviceMemory' in navigator &&
    typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory ===
      'number' &&
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4) <=
      2;

  // Progressive fallback ladder:
  // 1) Never create a throwaway probe context beforehand (prevents Android 10 GPU slot exhaustion).
  // 2) Always create a fresh <canvas> per tier (prevents poisoned canvas after failed webgl2 lookup).
  // 3) Always pass failIfMajorPerformanceCaveat: false so older Android 10 GPUs / Chrome 138 never block WebGL1.
  const candidates: ContextCandidate[] = [
    {
      kind: 'webgl2',
      attrs: {
        antialias: !isLowMemoryDevice,
        alpha: false,
        powerPreference: isLowMemoryDevice ? 'default' : 'high-performance',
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
      // Minimal default EGL attributes for picky Android 10 / WebView / APK drivers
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

  // Cap DPR cleanly across PC high-DPI & mobile screens so framebuffers stay fast
  // while MSAA antialiasing keeps toon outlines and geometry crisp.
  const rawDpr = window.devicePixelRatio || 1;
  const viewW = container.clientWidth || window.innerWidth;
  const dpr = isSoftwareGl
    ? 1
    : isLowMemoryDevice
      ? Math.min(rawDpr, 1.0)
      : viewW >= 1440
        ? Math.min(rawDpr, 1.15)
        : Math.min(rawDpr, 1.25);

  renderer.setPixelRatio(dpr);
  renderer.setSize(
    container.clientWidth || window.innerWidth,
    container.clientHeight || window.innerHeight,
    false,
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  // Use lightweight blob shadows on the character instead of heavy ShadowMap passes
  // for consistent smooth FPS even on 2GB RAM Android 10 phones.
  renderer.shadowMap.enabled = false;

  container.appendChild(activeCanvas);

  return {
    renderer,
    canvas: activeCanvas,
    isWebGL2: activeWebGL2,
    isSoftwareGl,
    rendererLabel,
  };
}
