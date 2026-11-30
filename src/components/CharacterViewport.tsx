import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ActionType,
  CameraPreset,
  CharacterSpecies,
  OutfitConfig,
} from '../types/character';
import { createCompatibleRenderer } from '../engine/rendererSetup';
import { CritterCharacterRig } from '../characters/characterRig';
import { createSkyIslandStage, SurfaceType } from '../worlds/skyIslandStage';
import { disposeSharedMaterialResources } from '../engine/materials';

interface CharacterViewportProps {
  species: CharacterSpecies;
  outfit: OutfitConfig;
  action: ActionType;
  cameraPreset: CameraPreset;
  moveInputRef: React.MutableRefObject<{ x: number; y: number }>;
  resetPoseSignal: number;
  jumpSignal: number;
  onSurfaceChange?: (surface: SurfaceType) => void;
}

const _moveVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

export const CharacterViewport: React.FC<CharacterViewportProps> = ({
  species,
  outfit,
  action,
  cameraPreset,
  moveInputRef,
  resetPoseSignal,
  jumpSignal,
  onSurfaceChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackError, setFallbackError] = useState<string | null>(null);

  const rigRef = useRef<CritterCharacterRig | null>(null);
  const stageRef = useRef<ReturnType<typeof createSkyIslandStage> | null>(null);
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  const isTransitioningCamRef = useRef<boolean>(true);
  const speciesRef = useRef<CharacterSpecies>(species);
  const outfitRef = useRef<OutfitConfig>(outfit);
  const onSurfaceChangeRef = useRef(onSurfaceChange);
  onSurfaceChangeRef.current = onSurfaceChange;

  // Physics refs synced from React signals
  const pendingJumpRef = useRef<boolean>(false);
  const pendingResetRef = useRef<boolean>(false);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) {
      speciesRef.current = species;
      outfitRef.current = outfit;
      return;
    }
    if (speciesRef.current !== species) {
      speciesRef.current = species;
      outfitRef.current = outfit;
      rig.rebuildCharacter(species, outfit);
    } else if (outfitRef.current !== outfit) {
      outfitRef.current = outfit;
      rig.applyOutfit(outfit);
    }
  }, [species, outfit]);

  useEffect(() => {
    rigRef.current?.setAction(action);
  }, [action]);

  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
    isTransitioningCamRef.current = true;
  }, [cameraPreset]);

  useEffect(() => {
    if (resetPoseSignal > 0) {
      pendingResetRef.current = true;
      isTransitioningCamRef.current = true;
    }
  }, [resetPoseSignal]);

  useEffect(() => {
    if (jumpSignal > 0) {
      pendingJumpRef.current = true;
    }
  }, [jumpSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let controls: OrbitControls | null = null;
    let stage: ReturnType<typeof createSkyIslandStage> | null = null;
    let rig: CritterCharacterRig | null = null;

    const keysPressed: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      keysPressed[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.code] = false;
    };

    try {
      const init = createCompatibleRenderer(container);
      renderer = init.renderer;
      const { canvas, isSoftwareGl, isWebGL2 } = init;

      scene = new THREE.Scene();
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.15, 110);

      stage = createSkyIslandStage(scene);
      stageRef.current = stage;
      const spawn = stage.getSpawnPoint();

      camera.position.set(spawn.x, spawn.y + 4.35, spawn.z + 7.2);

      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minPolarAngle = 0.25;
      controls.maxPolarAngle = Math.PI * 0.62; // Allow tilting slightly to admire floating island underside!
      controls.minDistance = 2.0;
      controls.maxDistance = 32;
      controls.target.set(spawn.x, spawn.y + 0.72, spawn.z);
      controls.update();

      controls.addEventListener('start', () => {
        isTransitioningCamRef.current = false;
      });

      rig = new CritterCharacterRig(speciesRef.current, outfitRef.current);
      rig.setAction(action);
      rig.root.position.set(spawn.x, spawn.y, spawn.z);
      rigRef.current = rig;
      scene.add(rig.root);

      let playerY = spawn.y;
      let velY = 0;
      let isAirborne = false;
      let lastSurface: SurfaceType = stage.getSurfaceType(spawn.x, spawn.z);
      onSurfaceChangeRef.current?.(lastSurface);

      const onContextLost = (event: Event) => {
        event.preventDefault();
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      };
      const onContextRestored = () => {
        if (!disposed) tick();
      };

      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      window.addEventListener('resize', handleResize);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      const clock = new THREE.Clock();

      const afterDraw = (cb: () => void) => {
        if (!renderer) return;
        if (isWebGL2) {
          const gl = renderer.getContext() as WebGL2RenderingContext;
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync
              ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
              : gl.SIGNALED;
            if (status === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      };

      const tick = () => {
        if (disposed || !renderer || !scene || !rig || !stage || !controls) {
          return;
        }

        const delta = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();

        if (pendingResetRef.current) {
          pendingResetRef.current = false;
          const sp = stage.getSpawnPoint();
          rig.root.position.set(sp.x, sp.y, sp.z);
          rig.root.rotation.y = 0;
          playerY = sp.y;
          velY = 0;
          isAirborne = false;
        }

        if (pendingJumpRef.current) {
          pendingJumpRef.current = false;
          if (!isAirborne) {
            velY = 6.35;
            isAirborne = true;
          }
        }

        // Combine keyboard + touch joystick input
        let ix = moveInputRef.current.x;
        let iy = moveInputRef.current.y;
        if (keysPressed['KeyA'] || keysPressed['ArrowLeft']) ix -= 1;
        if (keysPressed['KeyD'] || keysPressed['ArrowRight']) ix += 1;
        if (keysPressed['KeyW'] || keysPressed['ArrowUp']) iy -= 1;
        if (keysPressed['KeyS'] || keysPressed['ArrowDown']) iy += 1;

        _moveVec.set(ix, 0, iy);
        const inputLen = Math.min(_moveVec.length(), 1);
        let lookYaw = 0;

        if (inputLen > 0.08) {
          _moveVec.normalize();
          const camYaw = Math.atan2(
            camera.position.x - controls.target.x,
            camera.position.z - controls.target.z,
          );
          const worldAngle = Math.atan2(_moveVec.x, _moveVec.z) + camYaw;
          const speed = inputLen > 0.62 ? 3.55 : 1.95;

          const nx = rig.root.position.x + Math.sin(worldAngle) * speed * delta;
          const nz = rig.root.position.z + Math.cos(worldAngle) * speed * delta;
          const resolved = stage.resolveCollision(nx, nz, 0.36);

          rig.root.position.x = resolved.x;
          rig.root.position.z = resolved.z;

          let angleDiff = worldAngle - rig.root.rotation.y;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
          rig.root.rotation.y += angleDiff * Math.min(1, delta * 12);
          lookYaw = THREE.MathUtils.clamp(angleDiff, -1, 1);
        }

        const groundY = stage.getGroundHeight(
          rig.root.position.x,
          rig.root.position.z,
        );

        if (isAirborne) {
          velY -= 17.5 * delta;
          playerY += velY * delta;
          if (playerY <= groundY) {
            playerY = groundY;
            velY = 0;
            isAirborne = false;
          }
        } else {
          playerY = THREE.MathUtils.damp(playerY, groundY, 24, delta);
          if (Math.abs(playerY - groundY) < 0.004) playerY = groundY;
        }

        rig.root.position.y = playerY;
        const airHeight = Math.max(0, playerY - groundY);

        const surface = stage.getSurfaceType(
          rig.root.position.x,
          rig.root.position.z,
        );
        if (surface !== lastSurface) {
          lastSurface = surface;
          onSurfaceChangeRef.current?.(surface);
        }

        rig.update(delta, elapsed, inputLen, lookYaw, airHeight, isAirborne);
        stage.update(elapsed, delta);

        // Smooth camera tracking & presets
        const charPos = rig.root.position;
        const preset = cameraPresetRef.current;

        if (isTransitioningCamRef.current) {
          if (preset === 'animal-crossing') {
            _targetLookAt.set(charPos.x, groundY + 0.72, charPos.z);
            _targetCamPos.set(charPos.x, groundY + 4.35, charPos.z + 7.2);
          } else if (preset === 'overview') {
            _targetLookAt.set(0, 0.2, 0.5);
            _targetCamPos.set(0, 14.2, 24.5);
          } else if (preset === 'closeup') {
            _targetLookAt.set(charPos.x, groundY + 1.05, charPos.z);
            _targetCamPos.set(
              charPos.x + 0.25,
              groundY + 1.48,
              charPos.z + 2.55,
            );
          } else {
            _targetLookAt.set(charPos.x, groundY + 0.75, charPos.z);
            _targetCamPos.set(
              charPos.x + 3.4,
              groundY + 2.6,
              charPos.z + 5.1,
            );
          }

          const k = 6.2;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _targetCamPos.x,
            k,
            delta,
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _targetCamPos.y,
            k,
            delta,
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _targetCamPos.z,
            k,
            delta,
          );

          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _targetLookAt.x,
            k,
            delta,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _targetLookAt.y,
            k,
            delta,
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _targetLookAt.z,
            k,
            delta,
          );

          if (camera.position.distanceTo(_targetCamPos) < 0.04) {
            isTransitioningCamRef.current = false;
          }
        } else if (
          preset !== 'overview' &&
          (inputLen > 0.08 || Math.abs(groundY + 0.72 - controls.target.y) > 0.02)
        ) {
          // Smooth Animal Crossing follow cam across terrain & bridges
          const followK = 6.0;
          const prevX = controls.target.x;
          const prevY = controls.target.y;
          const prevZ = controls.target.z;

          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            charPos.x,
            followK,
            delta,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            groundY + 0.72,
            followK,
            delta,
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            charPos.z,
            followK,
            delta,
          );

          camera.position.x += controls.target.x - prevX;
          camera.position.y += controls.target.y - prevY;
          camera.position.z += controls.target.z - prevZ;
        }

        controls.update();
        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);

        controls?.dispose();
        rig?.dispose();
        stage?.dispose();
        disposeSharedMaterialResources();
        if (renderer) {
          const gl = renderer.getContext();
          renderer.dispose();
          try {
            gl.getExtension('WEBGL_lose_context')?.loseContext();
          } catch {
            // ignore
          }
        }
        if (canvas.parentElement === container) {
          container.removeChild(canvas);
        }
        rigRef.current = null;
        stageRef.current = null;
      };
    } catch (err) {
      setFallbackError(
        err instanceof Error
          ? err.message
          : 'Không thể khởi tạo đồ họa 3D trên trình duyệt này.',
      );
    }
  }, []);

  if (fallbackError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F6EFE2] p-6">
        <div className="max-w-md rounded-2xl border border-[#E2D6C3] bg-[#FFFDF8] p-6 text-center shadow-sm">
          <h2 className="font-display text-lg font-bold text-[#2D2620]">
            Chưa bật được 3D trên thiết bị này
          </h2>
          <p className="mt-2 text-sm text-[#6B5E52]">{fallbackError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl bg-[#4FA451] px-5 py-2.5 text-sm font-bold text-white shadow-sm active:scale-95"
          >
            Tải lại game
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 h-full w-full overflow-hidden"
    />
  );
};
