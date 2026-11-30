import * as THREE from 'three';
import { createToonMaterial, getBlobShadowTexture } from '../engine/materials';

/**
 * Cute 3D White Mouse ("Chuột Bé") companion rig & follower controller.
 * - `rayTargets` strictly registers ONLY visible mouse body meshes (NO enlarged hitbox,
 *   NO shadow disc) so clicking the pet responds exclusively on its exact 3D silhouette.
 * - Maintains a comfortable ~1.55m follow distance and >= 1.24m anti-overlap separation
 *   so it never crowds or clips into the player character.
 */
export class PetCompanion {
  public readonly root = new THREE.Group();
  public readonly rayTargets: THREE.Object3D[] = [];
  public readonly radius = 0.24;

  private readonly bodyGroup = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftEarPivot = new THREE.Group();
  private readonly rightEarPivot = new THREE.Group();
  private readonly tailPivot = new THREE.Group();
  private readonly pawPivots: THREE.Group[] = [];
  private readonly openEyes: THREE.Group[] = [];
  private readonly happyEyes: THREE.Mesh[] = [];
  private readonly shadowMesh: THREE.Mesh;

  private currentPetId = 'pet_mouse';
  private walkPhase = 0;
  private joyTimer = 0;
  private whistleRecalling = false;
  private recallTargetX = 0;
  private recallTargetZ = 0;
  private blinkTimer = 2.4;
  private isBlinking = false;
  private hasSpawned = false;

  constructor(petId = 'pet_mouse') {
    const shadowGeo = new THREE.PlaneGeometry(0.56, 0.56);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: getBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.y = 0.015;
    this.shadowMesh.renderOrder = 2;
    this.root.add(this.shadowMesh);

    this.root.add(this.bodyGroup);
    this.buildPetMesh(petId);
  }

  public setPetType(petId: string | null) {
    if (!petId) {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;
    if (this.currentPetId !== petId) {
      this.buildPetMesh(petId);
    }
  }

  private clearBody() {
    this.rayTargets.length = 0;
    this.pawPivots.length = 0;
    this.openEyes.length = 0;
    this.happyEyes.length = 0;
    while (this.bodyGroup.children.length > 0) {
      const child = this.bodyGroup.children[0];
      this.bodyGroup.remove(child);
      child.traverse((obj) => {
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
    }
  }

  private buildPetMesh(petId: string) {
    this.clearBody();
    this.currentPetId = petId;

    const palette: Record<
      string,
      { fur: string; belly: string; earInner: string; nose: string; tail: string }
    > = {
      pet_mouse: {
        fur: '#FFFDF9',
        belly: '#FFFFFF',
        earInner: '#F9B4CA',
        nose: '#F4729B',
        tail: '#F7A8C0',
      },
      pet_chip: {
        fur: '#FDE047',
        belly: '#FEF9C3',
        earInner: '#F9B4CA',
        nose: '#F4729B',
        tail: '#F7A8C0',
      },
    };
    const pal = palette[petId] ?? palette.pet_mouse;

    const furMat = createToonMaterial(pal.fur);
    const bellyMat = createToonMaterial(pal.belly);
    const earInnerMat = createToonMaterial(pal.earInner);
    const pinkMat = createToonMaterial(pal.nose);
    const tailMat = createToonMaterial(pal.tail);
    const eyeMat = createToonMaterial('#1F1613');
    const glintMat = createToonMaterial('#FFFFFF');
    const cheekMat = createToonMaterial('#FBB6CE');

    // Plump soft mouse torso (faces +Z)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 14), furMat);
    torso.scale.set(0.95, 0.84, 1.18);
    torso.position.set(0, 0.165, -0.02);
    this.bodyGroup.add(torso);

    // Cream-white tummy patch
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 10), bellyMat);
    belly.scale.set(0.88, 0.7, 0.96);
    belly.position.set(0, 0.125, 0.03);
    this.bodyGroup.add(belly);

    // Cute tiny head tilted slightly up to look friendly
    this.headGroup.position.set(0, 0.25, 0.14);
    this.headGroup.rotation.set(0, 0, 0);
    this.bodyGroup.add(this.headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), furMat);
    head.scale.set(1.06, 0.92, 1.05);
    this.headGroup.add(head);

    // Cute tapered mouse snout
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), furMat);
    snout.scale.set(0.92, 0.78, 1.18);
    snout.position.set(0, -0.026, 0.115);
    this.headGroup.add(snout);

    // Little pink button nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), pinkMat);
    nose.scale.set(1.1, 0.88, 0.95);
    nose.position.set(0, -0.012, 0.205);
    this.headGroup.add(nose);

    // Tiny mouse whiskers (delicate dark curves on both sides)
    const whiskerMat = createToonMaterial('#5B4A42');
    for (const side of [-1, 1]) {
      for (const wy of [-0.018, -0.036]) {
        const w = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.003, 0.085, 5),
          whiskerMat,
        );
        w.rotation.z = Math.PI / 2 + side * (wy > -0.025 ? -0.14 : 0.12);
        w.rotation.y = side * -0.18;
        w.position.set(side * 0.095, wy, 0.135);
        this.headGroup.add(w);
      }
    }

    // Large adorable round mouse ears for Chuột Bé & Chuột Bé Chíp
    const isRabbit = false;
    const buildEar = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.112, 0.105, -0.015);
      const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.086, 16, 12), furMat);
      earOuter.scale.set(1.0, 1.0, 0.36);
      earOuter.position.set(side * 0.02, 0.042, 0);
      const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), earInnerMat);
      earInner.scale.set(1.0, 1.0, 0.34);
      earInner.position.set(side * 0.02, 0.042, 0.015);
      pivot.rotation.y = side * 0.25;
      pivot.add(earOuter, earInner);
      this.headGroup.add(pivot);
    };
    buildEar(-1, this.leftEarPivot);
    buildEar(1, this.rightEarPivot);

    // Sparkling dark eyes + pink cheeks + happy ^ ^ eye arcs
    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.068, 0.022, 0.116);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), eyeMat);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 6), glintMat);
      glint.position.set(0.008, 0.01, 0.021);
      eyeGroup.add(ball, glint);
      this.headGroup.add(eyeGroup);
      this.openEyes.push(eyeGroup);

      const happyArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.024, 0.006, 6, 10, Math.PI),
        eyeMat,
      );
      happyArc.position.set(side * 0.068, 0.022, 0.126);
      happyArc.visible = false;
      this.headGroup.add(happyArc);
      this.happyEyes.push(happyArc);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), cheekMat);
      cheek.scale.set(1.15, 0.7, 0.35);
      cheek.position.set(side * 0.104, -0.028, 0.095);
      cheek.rotation.y = side * 0.55;
      this.headGroup.add(cheek);
    }

    // 4 cute little paws
    const pawOffsets: [number, number, number][] = [
      [-0.088, 0.055, 0.105],
      [0.088, 0.055, 0.105],
      [-0.095, 0.055, -0.115],
      [0.095, 0.055, -0.115],
    ];
    for (const [px, py, pz] of pawOffsets) {
      const pivot = new THREE.Group();
      pivot.position.set(px, py, pz);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), pinkMat);
      foot.scale.set(0.95, 0.68, 1.28);
      foot.position.set(0, -0.022, 0.015);
      pivot.add(foot);
      this.bodyGroup.add(pivot);
      this.pawPivots.push(pivot);
    }

    // Long cute curly pink mouse tail
    this.tailPivot.position.set(0, 0.145, -0.2);
    this.tailPivot.rotation.set(0, 0, 0);
    if (isRabbit) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), tailMat);
      puff.position.set(0, 0.01, -0.04);
      this.tailPivot.add(puff);
    } else {
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.03, 0.04, -0.11),
        new THREE.Vector3(-0.02, 0.11, -0.21),
        new THREE.Vector3(0.01, 0.19, -0.26),
      ]);
      const tailMesh = new THREE.Mesh(
        new THREE.TubeGeometry(tailCurve, 14, 0.014, 7, false),
        tailMat,
      );
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), tailMat);
      tailTip.position.set(0.01, 0.19, -0.26);
      this.tailPivot.add(tailMesh, tailTip);
    }
    this.bodyGroup.add(this.tailPivot);

    // Strictly register ONLY the actual visible meshes of the pet (exact hitbox!)
    this.bodyGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        this.rayTargets.push(obj);
      }
    });
  }

  public triggerJoyJump() {
    this.joyTimer = 2.25;
  }

  public triggerWhistleRecall(
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    getGroundHeight: (x: number, z: number, currentY?: number) => number,
    resolveCollision: (
      x: number,
      z: number,
      actorRadius?: number,
      currentY?: number,
    ) => { x: number; z: number },
  ) {
    // Pick a clean spot 1.55m beside/slightly in front of player so user clearly sees the pet run up!
    const angle = playerYaw + 0.55;
    const rawX = playerX + Math.sin(angle) * 1.55;
    const rawZ = playerZ + Math.cos(angle) * 1.55;
    const safe = resolveCollision(rawX, rawZ, this.radius, playerY);
    this.recallTargetX = safe.x;
    this.recallTargetZ = safe.z;
    this.whistleRecalling = true;

    // If pet was stranded on a different plateau or very far (>18m), bring it within quick sprint range first
    const dist = Math.hypot(playerX - this.root.position.x, playerZ - this.root.position.z);
    if (Math.abs(playerY - this.root.position.y) > 4.2 || dist > 18.0) {
      const spawnDist = 3.2;
      const sx = playerX + Math.sin(angle) * spawnDist;
      const sz = playerZ + Math.cos(angle) * spawnDist;
      const safeStart = resolveCollision(sx, sz, this.radius, playerY);
      const gy = getGroundHeight(safeStart.x, safeStart.z, playerY);
      this.root.position.set(safeStart.x, gy, safeStart.z);
    }
  }

  public getMenuAnchor(out: THREE.Vector3): THREE.Vector3 {
    out.set(
      this.root.position.x,
      this.root.position.y + 0.54,
      this.root.position.z,
    );
    return out;
  }

  public resetNearPlayer(
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    getGroundHeight: (x: number, z: number, currentY?: number) => number,
    resolveCollision: (
      x: number,
      z: number,
      actorRadius?: number,
      currentY?: number,
    ) => { x: number; z: number },
  ) {
    const backAngle = playerYaw + Math.PI * 0.76;
    const tx = playerX + Math.sin(backAngle) * 1.6;
    const tz = playerZ + Math.cos(backAngle) * 1.6;
    const safe = resolveCollision(tx, tz, this.radius, playerY);
    const gy = getGroundHeight(safe.x, safe.z, playerY);
    this.root.position.set(safe.x, gy, safe.z);
    this.root.rotation.y = playerYaw;
    this.whistleRecalling = false;
    this.hasSpawned = true;
  }

  public update(
    delta: number,
    elapsed: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    isPlayerClimbing: boolean,
    getGroundHeight: (x: number, z: number, currentY?: number) => number,
    resolveCollision: (
      x: number,
      z: number,
      actorRadius?: number,
      currentY?: number,
    ) => { x: number; z: number },
  ) {
    if (!this.root.visible) return;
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

    // Relocate onto player's plateau cleanly after vine climb or huge separation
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

    if (this.joyTimer > 0) {
      this.joyTimer = Math.max(0, this.joyTimer - dt);
    }

    // Blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (!this.isBlinking) {
        this.isBlinking = true;
        this.blinkTimer = 0.12;
      } else {
        this.isBlinking = false;
        this.blinkTimer = 2.4 + Math.random() * 2.2;
      }
    }

    let isMoving = false;
    let moveSpeed = 0;

    if (!isPlayerClimbing) {
      const dxToPlayer = playerX - pos.x;
      const dzToPlayer = playerZ - pos.z;
      const distToPlayer = Math.hypot(dxToPlayer, dzToPlayer) || 0.001;

      if (this.whistleRecalling) {
        const rdx = this.recallTargetX - pos.x;
        const rdz = this.recallTargetZ - pos.z;
        const rDist = Math.hypot(rdx, rdz);
        if (rDist < 0.25 || distToPlayer < 1.38) {
          this.whistleRecalling = false;
          this.joyTimer = Math.max(this.joyTimer, 0.85);
        } else {
          isMoving = true;
          moveSpeed = 5.6;
          const step = Math.min(rDist, moveSpeed * dt);
          const nx = pos.x + (rdx / rDist) * step;
          const nz = pos.z + (rdz / rDist) * step;
          const safe = resolveCollision(nx, nz, this.radius, pos.y);
          pos.x = safe.x;
          pos.z = safe.z;
          const yaw = Math.atan2(rdx, rdz);
          let diff = yaw - this.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.root.rotation.y += diff * Math.min(1, dt * 14);
        }
      } else {
        // Gentle follow zone:
        // - Start moving toward player if farther than 1.95m
        // - Stop at comfortable ~1.55m gap
        // - Push gently outward if player walks closer than 1.24m (no overlap!)
        const minSafeGap = 1.24;
        const followStartDist = 1.92;
        const followStopDist = 1.56;

        if (distToPlayer < minSafeGap) {
          const pushOut = Math.min(0.28, (minSafeGap - distToPlayer) * 1.15);
          const awayX = -dxToPlayer / distToPlayer;
          const awayZ = -dzToPlayer / distToPlayer;
          const safe = resolveCollision(
            pos.x + awayX * pushOut * Math.min(1, dt * 10),
            pos.z + awayZ * pushOut * Math.min(1, dt * 10),
            this.radius,
            pos.y,
          );
          pos.x = safe.x;
          pos.z = safe.z;
        } else if (distToPlayer > followStartDist) {
          isMoving = true;
          const excess = distToPlayer - followStopDist;
          moveSpeed = THREE.MathUtils.clamp(2.2 + excess * 0.9, 2.2, 4.4);
          const step = Math.min(excess, moveSpeed * dt);
          const nx = pos.x + (dxToPlayer / distToPlayer) * step;
          const nz = pos.z + (dzToPlayer / distToPlayer) * step;
          const safe = resolveCollision(nx, nz, this.radius, pos.y);
          pos.x = safe.x;
          pos.z = safe.z;

          const yaw = Math.atan2(dxToPlayer, dzToPlayer);
          let diff = yaw - this.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.root.rotation.y += diff * Math.min(1, dt * 11);
        } else if (this.joyTimer > 0) {
          // Turn affectionately toward player during joy play!
          const yaw = Math.atan2(dxToPlayer, dzToPlayer);
          let diff = yaw - this.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.root.rotation.y += diff * Math.min(1, dt * 10);
        }
      }
    }

    const groundY = getGroundHeight(pos.x, pos.z, playerY);
    pos.y = THREE.MathUtils.damp(pos.y, groundY, 20, dt);

    // Expressive body, ear, paw, tail & joy-jump animation
    let bodyY = 0;
    let bodyPitch = 0;
    let headPitch = 0;
    let earWiggle = 0;
    let tailWag = Math.sin(elapsed * 4.4) * 0.24;
    let isHappy = false;

    if (this.joyTimer > 0 && !isMoving) {
      isHappy = true;
      const bounce = Math.abs(Math.sin(elapsed * 11.5));
      bodyY = bounce * 0.34;
      bodyPitch = -0.12 + Math.sin(elapsed * 11.5) * 0.14;
      headPitch = -0.18;
      earWiggle = Math.sin(elapsed * 16) * 0.16;
      tailWag = Math.sin(elapsed * 14) * 0.55;
      this.shadowMesh.scale.setScalar(1 - bounce * 0.3);
    } else if (isMoving) {
      this.walkPhase += dt * (11 + moveSpeed * 1.4);
      const s = Math.sin(this.walkPhase);
      const hop = Math.abs(Math.cos(this.walkPhase));
      bodyY = hop * 0.065;
      bodyPitch = Math.sin(this.walkPhase * 2) * 0.06;
      earWiggle = s * 0.08;
      tailWag = s * 0.42;
      this.shadowMesh.scale.setScalar(0.95);
      for (let i = 0; i < this.pawPivots.length; i++) {
        const phaseOffset = i === 0 || i === 3 ? 0 : Math.PI;
        this.pawPivots[i].rotation.x = Math.sin(this.walkPhase + phaseOffset) * 0.58;
      }
    } else {
      const breath = Math.sin(elapsed * 3.1);
      bodyY = breath * 0.008;
      headPitch = Math.sin(elapsed * 1.9) * 0.04;
      earWiggle = Math.sin(elapsed * 2.5) * 0.04;
      this.shadowMesh.scale.setScalar(1.0);
      for (let i = 0; i < this.pawPivots.length; i++) {
        this.pawPivots[i].rotation.x = THREE.MathUtils.damp(
          this.pawPivots[i].rotation.x,
          0,
          12,
          dt,
        );
      }
    }

    this.bodyGroup.position.y = THREE.MathUtils.damp(
      this.bodyGroup.position.y,
      bodyY,
      18,
      dt,
    );
    this.bodyGroup.rotation.x = THREE.MathUtils.damp(
      this.bodyGroup.rotation.x,
      bodyPitch,
      14,
      dt,
    );
    this.headGroup.rotation.x = THREE.MathUtils.damp(
      this.headGroup.rotation.x,
      headPitch,
      14,
      dt,
    );
    this.leftEarPivot.rotation.z = earWiggle;
    this.rightEarPivot.rotation.z = -earWiggle;
    this.tailPivot.rotation.y = tailWag;
    this.tailPivot.rotation.x = Math.sin(elapsed * 5.2) * 0.1;

    for (let i = 0; i < this.openEyes.length; i++) {
      this.openEyes[i].visible = !isHappy;
      this.happyEyes[i].visible = isHappy;
      if (!isHappy) {
        const targetEyeY = this.isBlinking ? 0.1 : 1.0;
        this.openEyes[i].scale.y = THREE.MathUtils.damp(
          this.openEyes[i].scale.y,
          targetEyeY,
          26,
          dt,
        );
      }
    }
  }

  public dispose() {
    this.clearBody();
    this.shadowMesh.geometry.dispose();
    (this.shadowMesh.material as THREE.Material).dispose();
  }
}
