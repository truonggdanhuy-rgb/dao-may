import * as THREE from 'three';
import { getBlobShadowTexture } from '../engine/materials';
import {
  animateCreatureModel,
  buildCreatureStageMesh,
  CreatureModelHandle,
} from '../features/creatures/creatureModels';
import { CreatureStageIndex } from '../features/creatures/creatureCatalog';

type GroundHeightFn = (x: number, z: number, currentY?: number) => number;
type ResolveCollisionFn = (
  x: number,
  z: number,
  actorRadius?: number,
  currentY?: number,
) => { x: number; z: number };

/**
 * Parallel Creature/Egg Companion (`Trứng` + `Cấp 1` + `Cấp 2`):
 * - Walks side-by-side (`đi song song`) with regular PetCompanion without overlapping.
 * - Exposes the exact same click/radial menu & whistle/joy interaction API.
 */
export class EggPetCompanion {
  public readonly root = new THREE.Group();
  public readonly rayTargets: THREE.Object3D[] = [];
  public readonly radius = 0.26;

  private readonly shadowMesh: THREE.Mesh;
  private modelHandle: CreatureModelHandle | null = null;
  private currentKey = '';
  private hasSpawned = false;

  private mode: 'wander' | 'catchup' | 'frontApproach' = 'wander';
  private targetX = 0;
  private targetZ = 0;
  private wanderPauseTimer = 0.7;
  private frontHoldTimer = 0;
  private joyTimer = 0;
  private pendingJoyAfterApproach = false;
  private pendingJoyDuration = 2.6;

  constructor() {
    const shadowGeo = new THREE.PlaneGeometry(0.66, 0.66);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: getBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.y = 0.015;
    this.shadowMesh.renderOrder = 2;
    this.root.add(this.shadowMesh);
    this.root.visible = false;
  }

  public setCreature(egg: { id: string; stage: 0 | 1 | 2 } | null) {
    if (!egg) {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;
    const key = `${egg.id}:${egg.stage}`;
    if (key === this.currentKey && this.modelHandle) return;
    this.currentKey = key;
    this.rebuildModel(egg.id, egg.stage as CreatureStageIndex);
  }

  private clearModel() {
    this.rayTargets.length = 0;
    if (this.modelHandle) {
      this.root.remove(this.modelHandle.root);
      this.modelHandle.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mt) => mt.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      this.modelHandle = null;
    }
  }

  private rebuildModel(creatureId: string, stage: CreatureStageIndex) {
    this.clearModel();
    const handle = buildCreatureStageMesh(creatureId, stage);
    const scale = stage === 0 ? 0.92 : stage === 1 ? 1.02 : 1.05;
    handle.root.scale.setScalar(scale);
    this.root.add(handle.root);
    handle.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        this.rayTargets.push(obj);
      }
    });
    this.modelHandle = handle;
  }

  private computeFrontOfPlayerSpot(
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    resolveCollision: ResolveCollisionFn,
  ): { x: number; z: number } {
    // Slightly right-of-center in front of player so both pets fit side-by-side cleanly!
    const frontDist = 1.45;
    const rightOffset = 0.55;
    const rx = Math.cos(playerYaw);
    const rz = -Math.sin(playerYaw);
    const rawX = playerX + Math.sin(playerYaw) * frontDist + rx * rightOffset;
    const rawZ = playerZ + Math.cos(playerYaw) * frontDist + rz * rightOffset;
    return resolveCollision(rawX, rawZ, this.radius, playerY);
  }

  private ensureSamePlateauRange(
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    getGroundHeight: GroundHeightFn,
    resolveCollision: ResolveCollisionFn,
  ) {
    const dist = Math.hypot(
      playerX - this.root.position.x,
      playerZ - this.root.position.z,
    );
    if (Math.abs(playerY - this.root.position.y) > 4.2 || dist > 18.0) {
      this.resetNearPlayer(
        playerX,
        playerY,
        playerZ,
        playerYaw,
        getGroundHeight,
        resolveCollision,
      );
    }
  }

  public triggerJoyJump(
    playerX?: number,
    playerY?: number,
    playerZ?: number,
    playerYaw?: number,
    getGroundHeight?: GroundHeightFn,
    resolveCollision?: ResolveCollisionFn,
  ) {
    if (
      playerX !== undefined &&
      playerY !== undefined &&
      playerZ !== undefined &&
      playerYaw !== undefined &&
      getGroundHeight &&
      resolveCollision
    ) {
      this.ensureSamePlateauRange(
        playerX,
        playerY,
        playerZ,
        playerYaw,
        getGroundHeight,
        resolveCollision,
      );
      const frontSpot = this.computeFrontOfPlayerSpot(
        playerX,
        playerY,
        playerZ,
        playerYaw,
        resolveCollision,
      );
      const distToFront = Math.hypot(
        frontSpot.x - this.root.position.x,
        frontSpot.z - this.root.position.z,
      );
      this.targetX = frontSpot.x;
      this.targetZ = frontSpot.z;
      this.frontHoldTimer = 3.2;

      if (distToFront > 0.28) {
        this.mode = 'frontApproach';
        this.pendingJoyAfterApproach = true;
        this.pendingJoyDuration = 2.8;
      } else {
        this.mode = 'wander';
        this.pendingJoyAfterApproach = false;
        this.joyTimer = 2.8;
      }
      return;
    }
    this.joyTimer = 2.8;
    this.frontHoldTimer = Math.max(this.frontHoldTimer, 3.2);
  }

  public triggerWhistleRecall(
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    getGroundHeight: GroundHeightFn,
    resolveCollision: ResolveCollisionFn,
  ) {
    this.ensureSamePlateauRange(
      playerX,
      playerY,
      playerZ,
      playerYaw,
      getGroundHeight,
      resolveCollision,
    );
    const frontSpot = this.computeFrontOfPlayerSpot(
      playerX,
      playerY,
      playerZ,
      playerYaw,
      resolveCollision,
    );
    this.targetX = frontSpot.x;
    this.targetZ = frontSpot.z;
    this.mode = 'frontApproach';
    this.pendingJoyAfterApproach = true;
    this.pendingJoyDuration = 0.85;
    this.frontHoldTimer = 3.0;
  }

  public getMenuAnchor(out: THREE.Vector3): THREE.Vector3 {
    out.set(
      this.root.position.x,
      this.root.position.y + 0.72,
      this.root.position.z,
    );
    return out;
  }

  public resetNearPlayer(
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    getGroundHeight: GroundHeightFn,
    resolveCollision: ResolveCollisionFn,
  ) {
    // Opposite shoulder side compared to regular PetCompanion (-0.85 vs +0.85)
    const startAngle = playerYaw - 0.95;
    const tx = playerX + Math.sin(startAngle) * 1.85;
    const tz = playerZ + Math.cos(startAngle) * 1.85;
    const safe = resolveCollision(tx, tz, this.radius, playerY);
    const gy = getGroundHeight(safe.x, safe.z, playerY);
    this.root.position.set(safe.x, gy, safe.z);
    this.root.rotation.y = Math.atan2(playerX - safe.x, playerZ - safe.z);
    this.mode = 'wander';
    this.wanderPauseTimer = 0.8;
    this.frontHoldTimer = 0;
    this.pendingJoyAfterApproach = false;
    this.hasSpawned = true;
  }

  private pickParallelTarget(
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    getGroundHeight: GroundHeightFn,
    resolveCollision: ResolveCollisionFn,
    peerPos: { x: number; z: number } | null,
  ) {
    const pos = this.root.position;
    for (let attempt = 0; attempt < 8; attempt++) {
      // Gently favor right-flank arc so regular pet and creature pet stay side-by-side
      const baseAngle = playerYaw - Math.PI * 0.45 + (Math.random() - 0.5) * Math.PI * 1.1;
      const rad = 1.45 + Math.random() * 1.65;
      const rawX = playerX + Math.sin(baseAngle) * rad;
      const rawZ = playerZ + Math.cos(baseAngle) * rad;
      const safe = resolveCollision(rawX, rawZ, this.radius, playerY);
      const gy = getGroundHeight(safe.x, safe.z, playerY);
      const distFromPlayer = Math.hypot(safe.x - playerX, safe.z - playerZ);
      const distFromPeer = peerPos
        ? Math.hypot(safe.x - peerPos.x, safe.z - peerPos.z)
        : 99;
      if (
        Math.abs(gy - playerY) < 1.2 &&
        distFromPlayer >= 1.25 &&
        distFromPeer >= 1.05
      ) {
        this.targetX = safe.x;
        this.targetZ = safe.z;
        return;
      }
    }
    this.targetX = pos.x;
    this.targetZ = pos.z;
  }

  private turnSmoothlyToward(targetYaw: number, dt: number, responsiveness: number) {
    let diff = targetYaw - this.root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.root.rotation.y += diff * Math.min(1, dt * responsiveness);
  }

  public update(
    delta: number,
    elapsed: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    isPlayerClimbing: boolean,
    getGroundHeight: GroundHeightFn,
    resolveCollision: ResolveCollisionFn,
    pauseWander = false,
    peerPos: { x: number; z: number } | null = null,
  ) {
    if (!this.root.visible || !this.modelHandle) return;
    const dt = Math.min(delta, 0.05);
    const pos = this.root.position;

    if (!this.hasSpawned) {
      this.resetNearPlayer(
        playerX,
        playerY,
        playerZ,
        playerYaw,
        getGroundHeight,
        resolveCollision,
      );
    }

    if (!isPlayerClimbing && Math.abs(playerY - pos.y) > 4.2) {
      this.resetNearPlayer(
        playerX,
        playerY,
        playerZ,
        playerYaw,
        getGroundHeight,
        resolveCollision,
      );
    }

    if (this.joyTimer > 0) this.joyTimer = Math.max(0, this.joyTimer - dt);
    if (this.frontHoldTimer > 0) {
      this.frontHoldTimer = Math.max(0, this.frontHoldTimer - dt);
    }

    let isMoving = false;
    let moveSpeed = 0;

    if (!isPlayerClimbing) {
      // Parallel side-flank slot right next to player when running/walking!
      const flankYaw = playerYaw - 1.22;
      const flankX = playerX + Math.sin(flankYaw) * 1.62;
      const flankZ = playerZ + Math.cos(flankYaw) * 1.62;
      const dxToPlayer = playerX - pos.x;
      const dzToPlayer = playerZ - pos.z;
      const distToPlayer = Math.hypot(dxToPlayer, dzToPlayer) || 0.001;
      const yawToPlayer = Math.atan2(dxToPlayer, dzToPlayer);

      const ZONE_LEAVE_RADIUS = 3.85;
      const CATCHUP_RESUME_RADIUS = 2.05;
      const MIN_SAFE_GAP = 1.22;

      if (this.mode === 'frontApproach') {
        const frontSpot = this.computeFrontOfPlayerSpot(
          playerX,
          playerY,
          playerZ,
          playerYaw,
          resolveCollision,
        );
        this.targetX = frontSpot.x;
        this.targetZ = frontSpot.z;
        const rdx = this.targetX - pos.x;
        const rdz = this.targetZ - pos.z;
        const rDist = Math.hypot(rdx, rdz);
        if (rDist < 0.22 || this.frontHoldTimer <= 1.55) {
          this.mode = 'wander';
          this.wanderPauseTimer = 2.2;
          if (this.pendingJoyAfterApproach) {
            this.pendingJoyAfterApproach = false;
            this.joyTimer = this.pendingJoyDuration;
          }
          this.turnSmoothlyToward(yawToPlayer, dt, 15);
        } else {
          isMoving = true;
          moveSpeed = 5.5;
          const step = Math.min(rDist, moveSpeed * dt);
          const safe = resolveCollision(
            pos.x + (rdx / rDist) * step,
            pos.z + (rdz / rDist) * step,
            this.radius,
            pos.y,
          );
          const moved = Math.hypot(safe.x - pos.x, safe.z - pos.z);
          pos.x = safe.x;
          pos.z = safe.z;
          if (moved < step * 0.22) {
            this.mode = 'wander';
            this.wanderPauseTimer = 2.0;
            if (this.pendingJoyAfterApproach) {
              this.pendingJoyAfterApproach = false;
              this.joyTimer = this.pendingJoyDuration;
            }
            this.turnSmoothlyToward(yawToPlayer, dt, 15);
          } else {
            this.turnSmoothlyToward(Math.atan2(rdx, rdz), dt, 14);
          }
        }
      } else {
        if (distToPlayer > ZONE_LEAVE_RADIUS) {
          this.mode = 'catchup';
          this.frontHoldTimer = 0;
        } else if (
          this.mode === 'catchup' &&
          distToPlayer <= CATCHUP_RESUME_RADIUS
        ) {
          this.mode = 'wander';
          this.wanderPauseTimer = 0.8 + Math.random() * 1.0;
        }

        if (distToPlayer < MIN_SAFE_GAP) {
          const pushOut = Math.min(0.26, (MIN_SAFE_GAP - distToPlayer) * 1.15);
          const safe = resolveCollision(
            pos.x + (-dxToPlayer / distToPlayer) * pushOut * Math.min(1, dt * 10),
            pos.z + (-dzToPlayer / distToPlayer) * pushOut * Math.min(1, dt * 10),
            this.radius,
            pos.y,
          );
          pos.x = safe.x;
          pos.z = safe.z;
        }

        // Strict non-overlap separation from normal PetCompanion!
        if (peerPos) {
          const pdx = pos.x - peerPos.x;
          const pdz = pos.z - peerPos.z;
          const pDist = Math.hypot(pdx, pdz) || 0.001;
          const MIN_PEER_GAP = 0.96;
          if (pDist < MIN_PEER_GAP) {
            const sep = Math.min(0.32, (MIN_PEER_GAP - pDist) * 1.45);
            const safe = resolveCollision(
              pos.x + (pdx / pDist) * sep * Math.min(1, dt * 12),
              pos.z + (pdz / pDist) * sep * Math.min(1, dt * 12),
              this.radius,
              pos.y,
            );
            pos.x = safe.x;
            pos.z = safe.z;
          }
        }

        if (this.mode === 'catchup') {
          const fdx = flankX - pos.x;
          const fdz = flankZ - pos.z;
          const fDist = Math.hypot(fdx, fdz) || 0.001;
          isMoving = true;
          const excess = Math.max(0, fDist - 0.35);
          moveSpeed = THREE.MathUtils.clamp(2.8 + excess * 1.05, 2.8, 5.4);
          const step = Math.min(fDist, moveSpeed * dt);
          const safe = resolveCollision(
            pos.x + (fdx / fDist) * step,
            pos.z + (fdz / fDist) * step,
            this.radius,
            pos.y,
          );
          pos.x = safe.x;
          pos.z = safe.z;
          this.turnSmoothlyToward(Math.atan2(fdx, fdz), dt, 12);
        } else if (this.joyTimer > 0 || this.frontHoldTimer > 0 || pauseWander) {
          this.turnSmoothlyToward(yawToPlayer, dt, 12);
        } else {
          if (this.wanderPauseTimer > 0) {
            this.wanderPauseTimer -= dt;
            if (this.wanderPauseTimer <= 0) {
              this.pickParallelTarget(
                playerX,
                playerY,
                playerZ,
                playerYaw,
                getGroundHeight,
                resolveCollision,
                peerPos,
              );
            }
          } else {
            const wdx = this.targetX - pos.x;
            const wdz = this.targetZ - pos.z;
            const wDist = Math.hypot(wdx, wdz);
            if (wDist < 0.2) {
              this.wanderPauseTimer = 1.2 + Math.random() * 1.6;
            } else {
              isMoving = true;
              moveSpeed = 1.82;
              const step = Math.min(wDist, moveSpeed * dt);
              const safe = resolveCollision(
                pos.x + (wdx / wDist) * step,
                pos.z + (wdz / wDist) * step,
                this.radius,
                pos.y,
              );
              const moved = Math.hypot(safe.x - pos.x, safe.z - pos.z);
              pos.x = safe.x;
              pos.z = safe.z;
              if (moved < step * 0.2) {
                this.wanderPauseTimer = 0.7 + Math.random() * 0.8;
              } else {
                this.turnSmoothlyToward(Math.atan2(wdx, wdz), dt, 10);
              }
            }
          }
        }
      }
    }

    const groundY = getGroundHeight(pos.x, pos.z, playerY);
    pos.y = THREE.MathUtils.damp(pos.y, groundY, 20, dt);

    const animMode =
      this.joyTimer > 0 && !isMoving ? 'joy' : isMoving ? 'walk' : 'idle';
    animateCreatureModel(
      this.modelHandle,
      animMode,
      elapsed,
      dt,
      THREE.MathUtils.clamp(moveSpeed / 5.0, 0, 1),
      0,
      false,
    );
  }

  public dispose() {
    this.clearModel();
    this.shadowMesh.geometry.dispose();
    (this.shadowMesh.material as THREE.Material).dispose();
  }
}
