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
import { JacobBearNpc } from '../characters/jacobNpc';
import { TownNpcManager } from '../characters/townNpcs';
import {
  createSkyIslandStage,
  PicnicSeatInfo,
  SurfaceType,
} from '../worlds/skyIslandStage';
import { disposeSharedMaterialResources } from '../engine/materials';
import type { TownBuildingId, TownNpcSpec } from '../types/townSystem';

interface CharacterViewportProps {
  species: CharacterSpecies;
  outfit: OutfitConfig;
  action: ActionType;
  cameraPreset: CameraPreset;
  moveInputRef: React.MutableRefObject<{ x: number; y: number }>;
  resetPoseSignal: number;
  jumpSignal: number;
  portalLabelRef: React.RefObject<HTMLDivElement | null>;
  jacobLabelRef: React.RefObject<HTMLDivElement | null>;
  questBoardLabelRef: React.RefObject<HTMLDivElement | null>;
  townNpcLabelRef: React.RefObject<HTMLDivElement | null>;
  seatButtonRefs: React.MutableRefObject<(HTMLButtonElement | null)[]>;
  selectedPicnicSeat?: number | null;
  picnicSeatSignal?: number;
  jacobOpen?: boolean;
  jacobWaveSignal?: number;
  activeTownNpcId?: TownBuildingId | null;
  townNpcWaveSignal?: { id: TownBuildingId; seq: number } | null;
  onActionCancel?: () => void;
  onSurfaceChange?: (surface: SurfaceType) => void;
  onPortalProximityChange?: (near: boolean) => void;
  onPicnicProximityChange?: (near: boolean, seats: PicnicSeatInfo[]) => void;
  onActivePicnicSeatChange?: (seatId: number | null) => void;
  onJacobProximityChange?: (near: boolean) => void;
  onInteractJacob?: () => void;
  onQuestBoardProximityChange?: (near: boolean) => void;
  onInteractQuestBoard?: () => void;
  onNearestTownNpcChange?: (spec: TownNpcSpec | null) => void;
  onInteractTownNpc?: (id: TownBuildingId) => void;
}

const _moveVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _portalProj = new THREE.Vector3();
const _jacobProj = new THREE.Vector3();
const _jacobHead = new THREE.Vector3();
const _townNpcProj = new THREE.Vector3();
const _townNpcHead = new THREE.Vector3();
const _seatProj = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _spherical = new THREE.Spherical();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

export const CharacterViewport: React.FC<CharacterViewportProps> = ({
  species,
  outfit,
  action,
  cameraPreset,
  moveInputRef,
  resetPoseSignal,
  jumpSignal,
  portalLabelRef,
  jacobLabelRef,
  questBoardLabelRef,
  townNpcLabelRef,
  seatButtonRefs,
  selectedPicnicSeat = null,
  picnicSeatSignal = 0,
  jacobOpen = false,
  jacobWaveSignal = 0,
  activeTownNpcId = null,
  townNpcWaveSignal = null,
  onActionCancel,
  onSurfaceChange,
  onPortalProximityChange,
  onPicnicProximityChange,
  onActivePicnicSeatChange,
  onJacobProximityChange,
  onInteractJacob,
  onQuestBoardProximityChange,
  onInteractQuestBoard,
  onNearestTownNpcChange,
  onInteractTownNpc,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackError, setFallbackError] = useState<string | null>(null);

  const rigRef = useRef<CritterCharacterRig | null>(null);
  const jacobRef = useRef<JacobBearNpc | null>(null);
  const townNpcManagerRef = useRef<TownNpcManager | null>(null);
  const stageRef = useRef<ReturnType<typeof createSkyIslandStage> | null>(null);
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  const isTransitioningCamRef = useRef<boolean>(true);
  const speciesRef = useRef<CharacterSpecies>(species);
  const outfitRef = useRef<OutfitConfig>(outfit);
  const actionRef = useRef<ActionType>(action);
  const jacobOpenRef = useRef<boolean>(jacobOpen);
  jacobOpenRef.current = jacobOpen;
  const activeTownNpcIdRef = useRef<TownBuildingId | null>(activeTownNpcId);
  activeTownNpcIdRef.current = activeTownNpcId;
  const selectedPicnicSeatRef = useRef<number | null>(selectedPicnicSeat);
  selectedPicnicSeatRef.current = selectedPicnicSeat;
  const onActionCancelRef = useRef(onActionCancel);
  onActionCancelRef.current = onActionCancel;
  const onSurfaceChangeRef = useRef(onSurfaceChange);
  onSurfaceChangeRef.current = onSurfaceChange;
  const onPortalProximityRef = useRef(onPortalProximityChange);
  onPortalProximityRef.current = onPortalProximityChange;
  const onPicnicProximityRef = useRef(onPicnicProximityChange);
  onPicnicProximityRef.current = onPicnicProximityChange;
  const onActivePicnicSeatRef = useRef(onActivePicnicSeatChange);
  onActivePicnicSeatRef.current = onActivePicnicSeatChange;
  const onJacobProximityRef = useRef(onJacobProximityChange);
  onJacobProximityRef.current = onJacobProximityChange;
  const onInteractJacobRef = useRef(onInteractJacob);
  onInteractJacobRef.current = onInteractJacob;
  const onQuestBoardProximityRef = useRef(onQuestBoardProximityChange);
  onQuestBoardProximityRef.current = onQuestBoardProximityChange;
  const onInteractQuestBoardRef = useRef(onInteractQuestBoard);
  onInteractQuestBoardRef.current = onInteractQuestBoard;
  const onNearestTownNpcRef = useRef(onNearestTownNpcChange);
  onNearestTownNpcRef.current = onNearestTownNpcChange;
  const onInteractTownNpcRef = useRef(onInteractTownNpc);
  onInteractTownNpcRef.current = onInteractTownNpc;

  // Physics refs synced from React signals
  const pendingJumpRef = useRef<boolean>(false);
  const pendingResetRef = useRef<boolean>(false);
  const pendingPicnicSeatRef = useRef<boolean>(false);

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
    actionRef.current = action;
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
    if (picnicSeatSignal > 0) {
      pendingPicnicSeatRef.current = true;
    }
  }, [picnicSeatSignal]);

  useEffect(() => {
    if (jacobWaveSignal > 0) {
      jacobRef.current?.triggerWave();
    }
  }, [jacobWaveSignal]);

  useEffect(() => {
    if (townNpcWaveSignal) {
      townNpcManagerRef.current?.triggerWave(townNpcWaveSignal.id);
    }
  }, [townNpcWaveSignal]);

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
    let jacob: JacobBearNpc | null = null;
    let townNpcs: TownNpcManager | null = null;

    const keysPressed: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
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

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.3, 165);

      stage = createSkyIslandStage(scene);
      stageRef.current = stage;
      const spawn = stage.getSpawnPoint();
      const vineZone = stage.getVineZone();
      const portalAnchor = stage.getPortalAnchor();
      const picnicSeats = stage.getPicnicSeats();
      const picnicCenter = stage.getPicnicCenter();
      const diningSeats = stage.getDiningSeats();
      const diningTables = stage.getDiningTables();
      const allSeats: PicnicSeatInfo[] = [...picnicSeats, ...diningSeats];
      const questBoardAnchor = stage.getQuestBoardAnchor();
      const questBoardRayTargets = stage.getQuestBoardRayTargets();
      onPicnicProximityRef.current?.(false, picnicSeats);

      camera.position.set(spawn.x, spawn.y + 4.35, spawn.z + 7.2);

      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minPolarAngle = 0.25;
      controls.maxPolarAngle = Math.PI * 0.46; // Keep camera strictly above terrain so map rotation never clips underground
      controls.minDistance = 2.0;
      controls.maxDistance = 58;
      controls.target.set(spawn.x, spawn.y + 0.72, spawn.z);
      controls.update();

      let isUserDraggingCam = false;
      let manualCamCooldown = 0;

      controls.addEventListener('start', () => {
        isTransitioningCamRef.current = false;
        isUserDraggingCam = true;
        manualCamCooldown = 1.4;
      });
      controls.addEventListener('end', () => {
        isUserDraggingCam = false;
        manualCamCooldown = 1.4;
      });

      rig = new CritterCharacterRig(speciesRef.current, outfitRef.current);
      rig.setAction(actionRef.current);
      rig.root.position.set(spawn.x, spawn.y, spawn.z);
      rigRef.current = rig;
      scene.add(rig.root);

      const jacobStartY = stage.getGroundHeight(1.0, 1.6, 0);
      jacob = new JacobBearNpc(1.0, jacobStartY, 1.6);
      jacobRef.current = jacob;
      scene.add(jacob.root);

      townNpcs = new TownNpcManager();
      townNpcManagerRef.current = townNpcs;
      scene.add(townNpcs.root);

      let playerY = spawn.y;
      let velY = 0;
      let isAirborne = false;
      let isClimbing = false;
      let climbProgress = 0;
      let climbAnimPhase = 0;
      let vineCooldown = 0;
      let activeSeatId: number | null = null;
      let lastNearPortal = false;
      let lastSeatZoneKey = '';
      let activeZoneSeats: PicnicSeatInfo[] = [];
      let lastNearJacob = false;
      let lastNearQuestBoard = false;
      let lastNearestTownNpcId: TownBuildingId | null = null;
      let lastSurface: SurfaceType = stage.getSurfaceType(spawn.x, spawn.z, playerY);
      onSurfaceChangeRef.current?.(lastSurface);

      const clearActiveAction = () => {
        if (actionRef.current !== 'idle' && rig) {
          actionRef.current = 'idle';
          rig.setAction('idle');
          onActionCancelRef.current?.();
        }
      };

      // Exact 3D body raycast for Jacob NPC (tap only, ignoring camera drags)
      let downX = 0;
      let downY = 0;
      let downTime = 0;
      let downId = -1;
      const onCanvasPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
        downTime = performance.now();
        downId = e.pointerId;
      };
      const onCanvasPointerUp = (e: PointerEvent) => {
        if (e.pointerId !== downId) return;
        downId = -1;
        if (!rig) return;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 9) return;
        if (performance.now() - downTime > 380) return;
        if (isClimbing) return;

        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        _pointerNdc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        _raycaster.setFromCamera(_pointerNdc, camera);

        if (jacob && playerY < 5.5) {
          const dist = Math.hypot(
            rig.root.position.x - jacob.root.position.x,
            rig.root.position.z - jacob.root.position.z,
          );
          if (dist <= 3.6) {
            const hits = _raycaster.intersectObjects(jacob.rayTargets, false);
            if (hits.length > 0) {
              onInteractJacobRef.current?.();
              return;
            }
          }
        }

        if (playerY >= 10.2 && playerY < 15.8) {
          if (townNpcs) {
            const npcHits = _raycaster.intersectObjects(townNpcs.allRayTargets, false);
            if (npcHits.length > 0) {
              const hitId = npcHits[0].object.userData.townNpcId as TownBuildingId | undefined;
              if (hitId) {
                const inst = townNpcs.npcs.find((n) => n.spec.id === hitId);
                if (
                  inst &&
                  Math.hypot(
                    rig.root.position.x - inst.root.position.x,
                    rig.root.position.z - inst.root.position.z,
                  ) <= 4.3
                ) {
                  onInteractTownNpcRef.current?.(hitId);
                  return;
                }
              }
            }
          }

          const qbDist = Math.hypot(
            rig.root.position.x - questBoardAnchor.groundX,
            rig.root.position.z - questBoardAnchor.groundZ,
          );
          if (qbDist <= 4.2) {
            const hits = _raycaster.intersectObjects(questBoardRayTargets, false);
            if (hits.length > 0) {
              onInteractQuestBoardRef.current?.();
            }
          }
        }
      };
      canvas.addEventListener('pointerdown', onCanvasPointerDown);
      canvas.addEventListener('pointerup', onCanvasPointerUp);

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

        vineCooldown = Math.max(0, vineCooldown - delta);

        if (manualCamCooldown > 0 && !isUserDraggingCam) {
          manualCamCooldown = Math.max(0, manualCamCooldown - delta);
        }

        if (pendingResetRef.current) {
          pendingResetRef.current = false;
          const sp = stage.getSpawnPoint();
          rig.root.position.set(sp.x, sp.y, sp.z);
          rig.root.rotation.y = 0;
          playerY = sp.y;
          velY = 0;
          isAirborne = false;
          isClimbing = false;
          vineCooldown = 0.4;
          manualCamCooldown = 0;
          if (activeSeatId !== null) {
            activeSeatId = null;
            onActivePicnicSeatRef.current?.(null);
          }
        }

        if (pendingPicnicSeatRef.current) {
          pendingPicnicSeatRef.current = false;
          const targetId = selectedPicnicSeatRef.current;
          if (targetId === null || targetId === activeSeatId) {
            if (activeSeatId !== null) {
              activeSeatId = null;
              onActivePicnicSeatRef.current?.(null);
            }
          } else if (!isClimbing) {
            const seat = allSeats.find((s) => s.id === targetId);
            if (seat) {
              activeSeatId = seat.id;
              isAirborne = false;
              velY = 0;
              rig.root.position.set(seat.x, seat.y, seat.z);
              rig.root.rotation.y = seat.yaw;
              playerY = seat.y;
              onActivePicnicSeatRef.current?.(seat.id);
            }
          }
        }

        if (pendingJumpRef.current) {
          pendingJumpRef.current = false;
          clearActiveAction();
          if (activeSeatId !== null) {
            activeSeatId = null;
            onActivePicnicSeatRef.current?.(null);
          }
          if (isClimbing) {
            if (climbProgress > 0.72) {
              const exitY = stage.getGroundHeight(
                vineZone.x,
                vineZone.exitZ,
                vineZone.topY,
              );
              rig.root.position.set(vineZone.x, exitY, vineZone.exitZ);
              playerY = exitY;
            } else {
              rig.root.position.set(
                vineZone.x,
                vineZone.bottomY,
                vineZone.bottomZ + 0.95,
              );
              playerY = vineZone.bottomY;
            }
            isClimbing = false;
            vineCooldown = 0.65;
          } else if (!isAirborne) {
            velY = 6.35;
            isAirborne = true;
          }
        }

        let inputLen = 0;
        let lookYaw = 0;
        let groundY = playerY;

        if (isClimbing) {
          // Free climb control: up/down with W/S, ArrowUp/ArrowDown, or Joystick Y; pause when idle!
          let climbInput = 0;
          if (keysPressed['KeyW'] || keysPressed['ArrowUp']) climbInput += 1;
          if (keysPressed['KeyS'] || keysPressed['ArrowDown']) climbInput -= 1;
          if (Math.abs(moveInputRef.current.y) > 0.14) {
            climbInput -= moveInputRef.current.y;
          }
          climbInput = THREE.MathUtils.clamp(climbInput, -1, 1);

          climbProgress = THREE.MathUtils.clamp(
            climbProgress + climbInput * 0.28 * delta,
            0,
            1,
          );
          if (Math.abs(climbInput) > 0.12) {
            climbAnimPhase += climbInput * delta * 1.45;
          }

          const cy = THREE.MathUtils.lerp(
            vineZone.bottomY,
            vineZone.topY,
            climbProgress,
          );
          // Check cliff profile across feet, belly, and head/snout height so no part ever clips into cliff or vine
          const safeCliffZ = Math.max(
            vineZone.getCliffZAtY(cy),
            vineZone.getCliffZAtY(cy + 0.45),
            vineZone.getCliffZAtY(cy + 0.95),
          );
          const cz = safeCliffZ + 0.84;

          rig.root.position.set(vineZone.x, cy, cz);
          rig.root.rotation.y = Math.PI; // Face North into the vine & cliff wall
          playerY = cy;
          groundY = cy;

          if (climbProgress >= 0.995 && climbInput > 0.12) {
            isClimbing = false;
            vineCooldown = 0.7;
            const exitY = stage.getGroundHeight(
              vineZone.x,
              vineZone.exitZ,
              vineZone.topY,
            );
            rig.root.position.set(vineZone.x, exitY, vineZone.exitZ);
            playerY = exitY;
            groundY = exitY;
          } else if (climbProgress <= 0.005 && climbInput < -0.12) {
            isClimbing = false;
            vineCooldown = 0.7;
            rig.root.position.set(
              vineZone.x,
              vineZone.bottomY,
              vineZone.bottomZ + 0.95,
            );
            playerY = vineZone.bottomY;
            groundY = vineZone.bottomY;
          }
        } else {
          // Normal walking / running / jumping on lower island or upper town plateau
          let ix = moveInputRef.current.x;
          let iy = moveInputRef.current.y;
          if (keysPressed['KeyA'] || keysPressed['ArrowLeft']) ix -= 1;
          if (keysPressed['KeyD'] || keysPressed['ArrowRight']) ix += 1;
          if (keysPressed['KeyW'] || keysPressed['ArrowUp']) iy -= 1;
          if (keysPressed['KeyS'] || keysPressed['ArrowDown']) iy += 1;

          _moveVec.set(ix, 0, iy);
          inputLen = Math.min(_moveVec.length(), 1);

          if (activeSeatId !== null && inputLen > 0.14) {
            activeSeatId = null;
            onActivePicnicSeatRef.current?.(null);
          }

          if (inputLen > 0.14) {
            clearActiveAction();
          }

          if (activeSeatId !== null) {
            const seat = allSeats.find((s) => s.id === activeSeatId);
            if (seat) {
              rig.root.position.set(seat.x, seat.y, seat.z);
              rig.root.rotation.y = seat.yaw;
              playerY = seat.y;
              groundY = seat.y;
            }
            inputLen = 0;
          } else {
            let moveDirZ = 0;
            if (inputLen > 0.08) {
              _moveVec.normalize();
              const camYaw = Math.atan2(
                camera.position.x - controls.target.x,
                camera.position.z - controls.target.z,
              );
              const worldAngle = Math.atan2(_moveVec.x, _moveVec.z) + camYaw;
              moveDirZ = Math.cos(worldAngle);
              const speed = inputLen > 0.62 ? 3.7 : 2.05;

              const nx =
                rig.root.position.x + Math.sin(worldAngle) * speed * delta;
              const nz =
                rig.root.position.z + moveDirZ * speed * delta;
              let resolved = stage.resolveCollision(nx, nz, 0.36, playerY);

              // Prevent walking straight through Jacob NPC on lower island or 9 shopkeepers in town
              if (jacob && playerY < 5.5) {
                const jdx = resolved.x - jacob.root.position.x;
                const jdz = resolved.z - jacob.root.position.z;
                const minSep = 0.36 + jacob.radius;
                const distSq = jdx * jdx + jdz * jdz;
                if (distSq < minSep * minSep) {
                  const jDist = Math.sqrt(distSq) || 0.001;
                  resolved = stage.resolveCollision(
                    jacob.root.position.x + (jdx / jDist) * minSep,
                    jacob.root.position.z + (jdz / jDist) * minSep,
                    0.36,
                    playerY,
                  );
                }
              } else if (townNpcs && playerY >= 10.2 && playerY < 15.8) {
                const afterNpc = townNpcs.resolvePlayerCollision(resolved.x, resolved.z, 0.36);
                if (afterNpc.x !== resolved.x || afterNpc.z !== resolved.z) {
                  resolved = stage.resolveCollision(afterNpc.x, afterNpc.z, 0.36, playerY);
                }
              }

              rig.root.position.x = resolved.x;
              rig.root.position.z = resolved.z;

              let angleDiff = worldAngle - rig.root.rotation.y;
              while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
              while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
              rig.root.rotation.y += angleDiff * Math.min(1, delta * 12);
              lookYaw = THREE.MathUtils.clamp(angleDiff, -1, 1);
            }

            groundY = stage.getGroundHeight(
              rig.root.position.x,
              rig.root.position.z,
              playerY,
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

            // Buttonless automatic vine latch when approaching the bottom or top of the vine
            if (vineCooldown <= 0 && !isAirborne && inputLen > 0.14) {
              if (playerY < 5.5) {
                const dBottom = Math.hypot(
                  rig.root.position.x - vineZone.x,
                  rig.root.position.z - (vineZone.bottomZ + 0.35),
                );
                if (dBottom < 1.05 && (moveDirZ < -0.15 || dBottom < 0.72)) {
                  isClimbing = true;
                  climbProgress = 0.03;
                  velY = 0;
                  rig.root.rotation.y = Math.PI;
                }
              } else {
                const dTop = Math.hypot(
                  rig.root.position.x - vineZone.x,
                  rig.root.position.z - (vineZone.topZ - 1.05),
                );
                if (dTop < 1.15 && moveDirZ > 0.2) {
                  isClimbing = true;
                  climbProgress = 0.96;
                  velY = 0;
                  rig.root.rotation.y = Math.PI;
                }
              }
            }
          }
        }

        const airHeight = isClimbing ? 0 : Math.max(0, playerY - groundY);

        const surface = stage.getSurfaceType(
          rig.root.position.x,
          rig.root.position.z,
          playerY,
        );
        if (surface !== lastSurface) {
          lastSurface = surface;
          onSurfaceChangeRef.current?.(surface);
        }

        if (isClimbing) {
          clearActiveAction();
        }

        rig.update(
          delta,
          elapsed,
          inputLen,
          lookYaw,
          airHeight,
          isAirborne,
          isClimbing,
          climbAnimPhase,
          activeSeatId !== null,
        );
        jacob?.update(
          delta,
          elapsed,
          rig.root.position.x,
          rig.root.position.z,
          !isClimbing && playerY < 5.5,
          jacobOpenRef.current,
          stage.getGroundHeight,
          stage.resolveCollision,
        );
        townNpcs?.update(
          delta,
          elapsed,
          rig.root.position.x,
          rig.root.position.z,
          !isClimbing && playerY >= 10.2 && playerY < 15.8,
          activeTownNpcIdRef.current ?? null,
        );
        stage.update(elapsed, delta);

        // Smooth camera tracking, auto-follow & climbing framing (zero midpoint snap!)
        const charPos = rig.root.position;
        const preset = cameraPresetRef.current;
        const focusY = isClimbing ? charPos.y : groundY;

        if (isTransitioningCamRef.current) {
          if (preset === 'overview') {
            _targetLookAt.set(-2.5, 7.0, -24.0);
            _targetCamPos.set(22.0, 29.5, 27.0);
          } else if (preset === 'closeup') {
            _targetLookAt.set(charPos.x, focusY + 1.05, charPos.z);
            _targetCamPos.set(
              charPos.x + 0.25,
              focusY + 1.48,
              charPos.z + 2.55,
            );
          } else {
            // Classic steady 'animal-crossing' view behind & above player
            _targetLookAt.set(charPos.x, focusY + 0.72, charPos.z);
            _targetCamPos.set(charPos.x, focusY + 4.35, charPos.z + 7.2);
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
          controls.update();
        } else if (preset !== 'overview') {
          const followK = isClimbing ? 7.6 : 6.6;
          const prevX = controls.target.x;
          const prevY = controls.target.y;
          const prevZ = controls.target.z;

          const targetLookY = focusY + (preset === 'closeup' ? 1.02 : 0.72);

          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            charPos.x,
            followK,
            delta,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            targetLookY,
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

          controls.update();

          // Smooth climbing framing only (classic Animal Crossing keeps steady angle without dizzying spin!)
          if (!isUserDraggingCam && isClimbing) {
            _camOffset.copy(camera.position).sub(controls.target);
            _spherical.setFromVector3(_camOffset);

            const climbTargetDist = preset === 'closeup' ? 3.2 : 8.4;
            const climbTargetPhi = 1.04;
            _spherical.radius = THREE.MathUtils.damp(
              _spherical.radius,
              climbTargetDist,
              4.5,
              delta,
            );
            _spherical.phi = THREE.MathUtils.damp(
              _spherical.phi,
              climbTargetPhi,
              4.8,
              delta,
            );
            if (manualCamCooldown <= 0) {
              let thetaDiff = 0 - _spherical.theta;
              while (thetaDiff > Math.PI) thetaDiff -= Math.PI * 2;
              while (thetaDiff < -Math.PI) thetaDiff += Math.PI * 2;
              _spherical.theta += thetaDiff * (1 - Math.exp(-3.4 * delta));
            }

            _camOffset.setFromSpherical(_spherical);
            camera.position.copy(controls.target).add(_camOffset);
          }
        } else {
          controls.update();
        }

        // Keep camera strictly above terrain and outside steep cliff walls
        stage.clampCameraPosition(camera.position, playerY, focusY, isClimbing);

        renderer.render(scene, camera);

        // Zero-GC 3D-to-2D projection for "Cổng không gian" proximity floating label
        const portalDist =
          playerY < 5.5
            ? Math.hypot(
                charPos.x - portalAnchor.groundX,
                charPos.z - portalAnchor.groundZ,
              )
            : 99;
        let isNearPortal = portalDist < 4.0;
        if (isNearPortal) {
          _portalProj
            .set(portalAnchor.x, portalAnchor.y, portalAnchor.z)
            .project(camera);
          if (_portalProj.z > 1) {
            isNearPortal = false;
          } else if (portalLabelRef.current) {
            const w = container.clientWidth || window.innerWidth;
            const h = container.clientHeight || window.innerHeight;
            const sx = (_portalProj.x * 0.5 + 0.5) * w;
            const sy = (-_portalProj.y * 0.5 + 0.5) * h;
            portalLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        }
        if (isNearPortal !== lastNearPortal) {
          lastNearPortal = isNearPortal;
          onPortalProximityRef.current?.(isNearPortal);
        }

        // Zero-GC 3D-to-2D projection for "Jacob" brown bear NPC (visible only when close on lower island)
        let isNearJacob = false;
        if (jacob && !isClimbing && playerY < 5.5) {
          const jDist = Math.hypot(
            charPos.x - jacob.root.position.x,
            charPos.z - jacob.root.position.z,
          );
          if (jDist < 3.6) {
            jacob.getHeadAnchor(_jacobHead);
            _jacobProj.copy(_jacobHead).project(camera);
            if (_jacobProj.z <= 1) {
              isNearJacob = true;
              if (jacobLabelRef.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_jacobProj.x * 0.5 + 0.5) * w;
                const sy = (-_jacobProj.y * 0.5 + 0.5) * h;
                jacobLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        if (isNearJacob !== lastNearJacob) {
          lastNearJacob = isNearJacob;
          onJacobProximityRef.current?.(isNearJacob);
        }

        // Zero-GC 3D-to-2D projection for "Bảng nhiệm vụ" in Upper Town Square
        let isNearQuestBoard = false;
        if (!isClimbing && playerY >= 10.2 && playerY < 15.8) {
          const qbDist = Math.hypot(
            charPos.x - questBoardAnchor.groundX,
            charPos.z - questBoardAnchor.groundZ,
          );
          if (qbDist < 3.8) {
            _portalProj
              .set(questBoardAnchor.x, questBoardAnchor.y, questBoardAnchor.z)
              .project(camera);
            if (_portalProj.z <= 1) {
              isNearQuestBoard = true;
              if (questBoardLabelRef.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_portalProj.x * 0.5 + 0.5) * w;
                const sy = (-_portalProj.y * 0.5 + 0.5) * h;
                questBoardLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        if (isNearQuestBoard !== lastNearQuestBoard) {
          lastNearQuestBoard = isNearQuestBoard;
          onQuestBoardProximityRef.current?.(isNearQuestBoard);
        }

        // Zero-GC 3D-to-2D projection for nearest Town Shopkeeper NPC
        let nearestTownNpc = null;
        if (townNpcs && !isClimbing && playerY >= 10.2 && playerY < 15.8) {
          const candidate = townNpcs.getNearestNpc(charPos.x, charPos.z, 3.6);
          if (candidate) {
            townNpcs.getHeadAnchor(candidate, _townNpcHead);
            _townNpcProj.copy(_townNpcHead).project(camera);
            if (_townNpcProj.z <= 1) {
              nearestTownNpc = candidate;
              if (townNpcLabelRef.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_townNpcProj.x * 0.5 + 0.5) * w;
                const sy = (-_townNpcProj.y * 0.5 + 0.5) * h;
                townNpcLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        const nextTownNpcId = nearestTownNpc ? nearestTownNpc.spec.id : null;
        if (nextTownNpcId !== lastNearestTownNpcId) {
          lastNearestTownNpcId = nextTownNpcId;
          onNearestTownNpcRef.current?.(nearestTownNpc ? nearestTownNpc.spec : null);
        }

        // Hilltop picnic blanket (4 cushions) + Restaurant 2 tables (8 chairs) proximity & projection
        let nextZoneKey = '';
        if (!isClimbing && playerY >= 15.8) {
          if (Math.hypot(charPos.x - picnicCenter.x, charPos.z - picnicCenter.z) < 2.25) {
            nextZoneKey = 'picnic';
          }
        } else if (!isClimbing && playerY >= 10.2 && playerY < 15.8) {
          let bestDist = 2.45;
          let bestTableId: number | null = null;
          for (const tbl of diningTables) {
            const d = Math.hypot(charPos.x - tbl.x, charPos.z - tbl.z);
            if (d < bestDist) {
              bestDist = d;
              bestTableId = tbl.id;
            }
          }
          if (bestTableId !== null) {
            nextZoneKey = `table-${bestTableId}`;
          }
        }

        if (nextZoneKey !== lastSeatZoneKey) {
          lastSeatZoneKey = nextZoneKey;
          if (nextZoneKey === 'picnic') {
            activeZoneSeats = picnicSeats;
          } else if (nextZoneKey.startsWith('table-')) {
            const tblId = Number(nextZoneKey.slice(6));
            const tbl = diningTables.find((t) => t.id === tblId);
            activeZoneSeats = tbl
              ? diningSeats.filter((s) => tbl.seatIds.includes(s.id))
              : [];
          } else {
            activeZoneSeats = [];
          }
          onPicnicProximityRef.current?.(activeZoneSeats.length > 0, activeZoneSeats);
          if (activeZoneSeats.length === 0 && activeSeatId !== null) {
            activeSeatId = null;
            onActivePicnicSeatRef.current?.(null);
          }
        }

        if (activeZoneSeats.length > 0 && activeSeatId === null) {
          const w = container.clientWidth || window.innerWidth;
          const h = container.clientHeight || window.innerHeight;
          for (let i = 0; i < activeZoneSeats.length; i++) {
            const btn = seatButtonRefs.current[i];
            const seat = activeZoneSeats[i];
            if (!btn || !seat) continue;
            _seatProj.set(seat.x, seat.y + 0.45, seat.z).project(camera);
            if (_seatProj.z > 1) {
              btn.style.visibility = 'hidden';
            } else {
              const sx = (_seatProj.x * 0.5 + 0.5) * w;
              const sy = (-_seatProj.y * 0.5 + 0.5) * h;
              btn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              btn.style.visibility = 'visible';
            }
          }
        }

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
        canvas.removeEventListener('pointerdown', onCanvasPointerDown);
        canvas.removeEventListener('pointerup', onCanvasPointerUp);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);

        controls?.dispose();
        rig?.dispose();
        jacob?.dispose();
        townNpcs?.dispose();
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
        jacobRef.current = null;
        townNpcManagerRef.current = null;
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
