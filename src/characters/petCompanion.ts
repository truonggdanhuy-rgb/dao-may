import * as THREE from 'three';
import { createToonMaterial, getBlobShadowTexture } from '../engine/materials';

type GroundHeightFn = (x: number, z: number, currentY?: number) => number;
type ResolveCollisionFn = (
  x: number,
  z: number,
  actorRadius?: number,
  currentY?: number,
) => { x: number; z: number };

/**
 * Articulated 3D Mouse Companion ("Chuột Bé" & "Chuột Bé Chíp"):
 * - Organic pear-shaped body (LatheGeometry), articulated spine/neck/head,
 *   twitching nose & whiskers, cupped ears, 4 jointed limbs (fur shoulders/thighs + pink paws),
 *   and a 3-segment fluid S-wave tail.
 * - Cozy Zone Wander AI: scurries ("lon ton") freely around nearby spots while the
 *   player stays within the zone, pausing to sniff & look around; runs to catch up
 *   only when the player leaves the zone.
 * - Stands directly in front of the player facing them for both Whistle recall
 *   and Joy/Play interactions.
 * - `rayTargets` strictly includes visible body meshes only (exact silhouette click).
 */
export class PetCompanion {
  public readonly root = new THREE.Group();
  public readonly rayTargets: THREE.Object3D[] = [];
  public readonly radius = 0.24;

  // Articulated rig hierarchy
  private readonly hipPivot = new THREE.Group();
  private readonly bodySquashGroup = new THREE.Group();
  private readonly chestPivot = new THREE.Group();
  private readonly neckPivot = new THREE.Group();
  private readonly headPivot = new THREE.Group();
  private readonly noseGroup = new THREE.Group();
  private readonly whiskerPivotL = new THREE.Group();
  private readonly whiskerPivotR = new THREE.Group();
  private readonly leftEarPivot = new THREE.Group();
  private readonly rightEarPivot = new THREE.Group();

  private readonly frontLeftArm = new THREE.Group();
  private readonly frontLeftPaw = new THREE.Group();
  private readonly frontRightArm = new THREE.Group();
  private readonly frontRightPaw = new THREE.Group();
  private readonly backLeftThigh = new THREE.Group();
  private readonly backLeftFoot = new THREE.Group();
  private readonly backRightThigh = new THREE.Group();
  private readonly backRightFoot = new THREE.Group();

  private readonly tailBasePivot = new THREE.Group();
  private readonly tailMidPivot = new THREE.Group();
  private readonly tailTipPivot = new THREE.Group();

  private readonly openEyes: THREE.Group[] = [];
  private readonly happyEyes: THREE.Mesh[] = [];
  private readonly shadowMesh: THREE.Mesh;

  private currentPetId = 'pet_mouse';
  private hasSpawned = false;

  // Interaction & AI states
  private mode: 'wander' | 'catchup' | 'frontApproach' = 'wander';
  private targetX = 0;
  private targetZ = 0;
  private wanderPauseTimer = 0.9;
  private frontHoldTimer = 0;
  private joyTimer = 0;
  private pendingJoyAfterApproach = false;
  private pendingJoyDuration = 2.35;

  // Organic micro-motion timers
  private walkPhase = 0;
  private blinkTimer = 2.4;
  private isBlinking = false;
  private sniffBurstTimer = 1.6;
  private sniffActiveTimer = 0;
  private headTiltTarget = 0;
  private headYawTarget = 0;
  private lookTimer = 1.4;
  private earFlickPhaseL = 0;
  private earFlickPhaseR = 0;
  private earFlickCooldown = 2.0;

  constructor(petId = 'pet_mouse') {
    const shadowGeo = new THREE.PlaneGeometry(0.58, 0.58);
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

    this.root.add(this.hipPivot);
    this.hipPivot.add(this.bodySquashGroup);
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
    this.openEyes.length = 0;
    this.happyEyes.length = 0;

    const groupsToEmpty = [
      this.bodySquashGroup,
      this.chestPivot,
      this.neckPivot,
      this.headPivot,
      this.noseGroup,
      this.whiskerPivotL,
      this.whiskerPivotR,
      this.leftEarPivot,
      this.rightEarPivot,
      this.frontLeftArm,
      this.frontLeftPaw,
      this.frontRightArm,
      this.frontRightPaw,
      this.backLeftThigh,
      this.backLeftFoot,
      this.backRightThigh,
      this.backRightFoot,
      this.tailBasePivot,
      this.tailMidPivot,
      this.tailTipPivot,
    ];

    for (const grp of groupsToEmpty) {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        grp.remove(child);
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
      grp.position.set(0, 0, 0);
      grp.rotation.set(0, 0, 0);
      grp.scale.set(1, 1, 1);
    }
  }

  private buildPetMesh(petId: string) {
    this.clearBody();
    this.currentPetId = petId;

    const palette: Record<
      string,
      {
        fur: string;
        furShade: string;
        belly: string;
        earInner: string;
        nose: string;
        tail: string;
        cheek: string;
      }
    > = {
      pet_mouse: {
        fur: '#FFFDF8',
        furShade: '#F5EFE6',
        belly: '#FFFFFF',
        earInner: '#F9B4CA',
        nose: '#F4729B',
        tail: '#F7A8C0',
        cheek: '#FBB6CE',
      },
      pet_chip: {
        fur: '#FDE047',
        furShade: '#FACC15',
        belly: '#FEF9C3',
        earInner: '#F9B4CA',
        nose: '#F4729B',
        tail: '#F7A8C0',
        cheek: '#F9A8D4',
      },
    };
    const pal = palette[petId] ?? palette.pet_mouse;

    const furMat = createToonMaterial(pal.fur);
    const furShadeMat = createToonMaterial(pal.furShade);
    const bellyMat = createToonMaterial(pal.belly);
    const earInnerMat = createToonMaterial(pal.earInner);
    const pinkMat = createToonMaterial(pal.nose);
    const tailMat = createToonMaterial(pal.tail);
    const eyeMat = createToonMaterial('#1F1613');
    const glintMat = createToonMaterial('#FFFFFF');
    const cheekMat = createToonMaterial(pal.cheek);
    const whiskerMat = createToonMaterial('#5B4A42');

    // 1. ORGANIC PEAR-SHAPED LOWER HAUNCH / PELVIS (LatheGeometry oriented +Z)
    const bodyProfile = [
      new THREE.Vector2(0.001, -0.175),
      new THREE.Vector2(0.115, -0.155),
      new THREE.Vector2(0.162, -0.095),
      new THREE.Vector2(0.168, -0.02),
      new THREE.Vector2(0.148, 0.06),
      new THREE.Vector2(0.122, 0.13),
      new THREE.Vector2(0.001, 0.155),
    ];
    const bodyGeo = new THREE.LatheGeometry(bodyProfile, 22);
    bodyGeo.rotateX(Math.PI / 2);
    const torsoMesh = new THREE.Mesh(bodyGeo, furMat);
    torsoMesh.scale.set(1.0, 0.88, 1.0);
    torsoMesh.position.set(0, 0.145, -0.025);
    this.bodySquashGroup.add(torsoMesh);

    // Soft cream tummy contour nestled cleanly along underside
    const bellyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 16, 12),
      bellyMat,
    );
    bellyMesh.scale.set(0.9, 0.58, 1.18);
    bellyMesh.position.set(0, 0.105, 0.015);
    this.bodySquashGroup.add(bellyMesh);

    // 2. ARTICULATED CHEST / SPINE PIVOT (allows curving spine when sniffing or rearing up!)
    this.chestPivot.position.set(0, 0.155, 0.055);
    this.bodySquashGroup.add(this.chestPivot);

    const chestFluff = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 16, 12),
      bellyMat,
    );
    chestFluff.scale.set(0.92, 0.85, 0.9);
    chestFluff.position.set(0, 0.015, 0.045);
    this.chestPivot.add(chestFluff);

    // 3. NECK & EXPRESSIVE SCULPTED HEAD
    this.neckPivot.position.set(0, 0.068, 0.072);
    this.chestPivot.add(this.neckPivot);

    this.headPivot.position.set(0, 0.032, 0.022);
    this.neckPivot.add(this.headPivot);

    // Cranium + softly puffed cheeks
    const cranium = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 22, 16),
      furMat,
    );
    cranium.scale.set(1.06, 0.9, 1.02);
    this.headPivot.add(cranium);

    for (const side of [-1, 1]) {
      const cheekFluff = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 12, 10),
        furMat,
      );
      cheekFluff.scale.set(1.05, 0.82, 0.95);
      cheekFluff.position.set(side * 0.074, -0.028, 0.052);
      this.headPivot.add(cheekFluff);

      const cheekBlush = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 10, 8),
        cheekMat,
      );
      cheekBlush.scale.set(1.15, 0.65, 0.35);
      cheekBlush.position.set(side * 0.102, -0.026, 0.088);
      cheekBlush.rotation.y = side * 0.58;
      this.headPivot.add(cheekBlush);
    }

    // Tapered mouse muzzle bridge
    const muzzleProfile = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.068, 0.012),
      new THREE.Vector2(0.056, 0.055),
      new THREE.Vector2(0.036, 0.095),
      new THREE.Vector2(0.016, 0.116),
      new THREE.Vector2(0.001, 0.12),
    ];
    const muzzleGeo = new THREE.LatheGeometry(muzzleProfile, 16);
    muzzleGeo.rotateX(Math.PI / 2);
    const muzzle = new THREE.Mesh(muzzleGeo, furMat);
    muzzle.scale.set(1.04, 0.82, 1.0);
    muzzle.position.set(0, -0.024, 0.072);
    this.headPivot.add(muzzle);

    // Cute tiny mouth smile tucked beneath muzzle
    const mouthArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.018, 0.0045, 6, 10, Math.PI),
      whiskerMat,
    );
    mouthArc.rotation.x = Math.PI + 0.2;
    mouthArc.position.set(0, -0.048, 0.146);
    this.headPivot.add(mouthArc);

    // Twitching Pink Button Nose + Delicate Whisker Fan
    this.noseGroup.position.set(0, -0.015, 0.186);
    this.headPivot.add(this.noseGroup);

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 12, 10),
      pinkMat,
    );
    nose.scale.set(1.15, 0.86, 0.92);
    this.noseGroup.add(nose);

    const buildWhiskers = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.05, -0.022, 0.146);
      for (let i = 0; i < 3; i++) {
        const w = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0028, 0.0012, 0.084, 6),
          whiskerMat,
        );
        const fanAngle = (i - 1) * 0.19;
        w.rotation.z = Math.PI / 2 + side * fanAngle;
        w.rotation.y = side * (-0.28 + i * 0.08);
        w.position.set(side * 0.04, (1 - i) * 0.009, -i * 0.004);
        pivot.add(w);
      }
      this.headPivot.add(pivot);
    };
    buildWhiskers(-1, this.whiskerPivotL);
    buildWhiskers(1, this.whiskerPivotR);

    // Expressive Glossy Eyes + Happy ^ ^ Arcs
    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.064, 0.026, 0.108);
      eyeGroup.rotation.y = side * 0.18;
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 14, 12),
        eyeMat,
      );
      const glintMain = new THREE.Mesh(
        new THREE.SphereGeometry(0.0085, 8, 6),
        glintMat,
      );
      glintMain.position.set(0.006, 0.009, 0.02);
      const glintSub = new THREE.Mesh(
        new THREE.SphereGeometry(0.0042, 6, 5),
        glintMat,
      );
      glintSub.position.set(-0.006, -0.006, 0.021);
      eyeGroup.add(ball, glintMain, glintSub);
      this.headPivot.add(eyeGroup);
      this.openEyes.push(eyeGroup);

      const happyArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.022, 0.0055, 6, 12, Math.PI),
        eyeMat,
      );
      happyArc.position.set(side * 0.064, 0.024, 0.118);
      happyArc.rotation.y = side * 0.18;
      happyArc.visible = false;
      this.headPivot.add(happyArc);
      this.happyEyes.push(happyArc);
    }

    // Cupped Soft Mouse Ears (rounded outer fur rim + concave pink cup)
    const buildEar = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.098, 0.092, -0.015);
      pivot.rotation.set(-0.08, side * 0.34, side * -0.18);

      const earOuter = new THREE.Mesh(
        new THREE.SphereGeometry(0.082, 18, 14),
        furMat,
      );
      earOuter.scale.set(1.0, 1.04, 0.32);
      earOuter.position.set(side * 0.022, 0.045, 0);

      const earInner = new THREE.Mesh(
        new THREE.SphereGeometry(0.056, 14, 10),
        earInnerMat,
      );
      earInner.scale.set(0.95, 0.98, 0.24);
      earInner.position.set(side * 0.022, 0.044, 0.014);

      pivot.add(earOuter, earInner);
      this.headPivot.add(pivot);
    };
    buildEar(-1, this.leftEarPivot);
    buildEar(1, this.rightEarPivot);

    // 4. ARTICULATED LIMBS (Fur Shoulders & Thigh Haunches + Jointed Pink Paws!)
    const buildFrontLimb = (
      side: -1 | 1,
      shoulderPivot: THREE.Group,
      pawPivot: THREE.Group,
    ) => {
      shoulderPivot.position.set(side * 0.095, -0.055, 0.048);
      const upperArm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.032, 0.042, 6, 10),
        furShadeMat,
      );
      upperArm.position.set(0, -0.026, 0.005);
      shoulderPivot.add(upperArm);

      pawPivot.position.set(0, -0.066, 0.014);
      const paw = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 12, 10),
        pinkMat,
      );
      paw.scale.set(0.92, 0.62, 1.24);
      paw.position.set(0, -0.008, 0.012);
      pawPivot.add(paw);
      shoulderPivot.add(pawPivot);
      this.chestPivot.add(shoulderPivot);
    };
    buildFrontLimb(-1, this.frontLeftArm, this.frontLeftPaw);
    buildFrontLimb(1, this.frontRightArm, this.frontRightPaw);

    const buildHindLimb = (
      side: -1 | 1,
      thighPivot: THREE.Group,
      footPivot: THREE.Group,
    ) => {
      thighPivot.position.set(side * 0.112, 0.112, -0.095);
      const haunch = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 14, 12),
        furShadeMat,
      );
      haunch.scale.set(0.84, 0.94, 1.12);
      haunch.position.set(0, -0.022, 0.008);
      thighPivot.add(haunch);

      footPivot.position.set(0, -0.088, 0.015);
      const foot = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 12, 10),
        pinkMat,
      );
      foot.scale.set(0.86, 0.56, 1.56);
      foot.position.set(0, -0.008, 0.024);
      footPivot.add(foot);
      thighPivot.add(footPivot);
      this.bodySquashGroup.add(thighPivot);
    };
    buildHindLimb(-1, this.backLeftThigh, this.backLeftFoot);
    buildHindLimb(1, this.backRightThigh, this.backRightFoot);

    // 5. 3-SEGMENT FLUID ARTICULATED TAIL (base-at-origin along -Z + seamless joint spheres)
    const createTailSegGeo = (rBase: number, rTip: number, len: number) => {
      const geo = new THREE.CylinderGeometry(rTip, rBase, len, 12);
      // Shift so base sits at (0,0,0) and tip at (0,len,0), then rotate +Y -> -Z
      geo.translate(0, len * 0.5, 0);
      geo.rotateX(-Math.PI / 2);
      return geo;
    };

    const seg1Len = 0.112;
    const seg2Len = 0.108;
    const seg3Len = 0.092;

    this.tailBasePivot.position.set(0, 0.125, -0.166);
    this.bodySquashGroup.add(this.tailBasePivot);

    const tailRootBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.021, 10, 8),
      tailMat,
    );
    const seg1 = new THREE.Mesh(
      createTailSegGeo(0.021, 0.0155, seg1Len),
      tailMat,
    );
    this.tailBasePivot.add(tailRootBall, seg1);

    this.tailMidPivot.position.set(0, 0, -(seg1Len - 0.003));
    this.tailBasePivot.add(this.tailMidPivot);

    const midJointBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.0155, 10, 8),
      tailMat,
    );
    const seg2 = new THREE.Mesh(
      createTailSegGeo(0.0155, 0.0105, seg2Len),
      tailMat,
    );
    this.tailMidPivot.add(midJointBall, seg2);

    this.tailTipPivot.position.set(0, 0, -(seg2Len - 0.003));
    this.tailMidPivot.add(this.tailTipPivot);

    const tipJointBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.0105, 10, 8),
      tailMat,
    );
    const seg3 = new THREE.Mesh(
      createTailSegGeo(0.0105, 0.005, seg3Len),
      tailMat,
    );
    const tipBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.0055, 8, 6),
      tailMat,
    );
    tipBall.position.set(0, 0, -seg3Len);
    this.tailTipPivot.add(tipJointBall, seg3, tipBall);

    // Strictly register visible pet body meshes for exact silhouette raycasting
    this.bodySquashGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        this.rayTargets.push(obj);
      }
    });
  }

  private computeFrontOfPlayerSpot(
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    resolveCollision: ResolveCollisionFn,
  ): { x: number; z: number } {
    const frontDist = 1.38;
    const rawX = playerX + Math.sin(playerYaw) * frontDist;
    const rawZ = playerZ + Math.cos(playerYaw) * frontDist;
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
      const spawnDist = 3.2;
      const sx = playerX + Math.sin(playerYaw) * spawnDist;
      const sz = playerZ + Math.cos(playerYaw) * spawnDist;
      const safeStart = resolveCollision(sx, sz, this.radius, playerY);
      const gy = getGroundHeight(safeStart.x, safeStart.z, playerY);
      this.root.position.set(safeStart.x, gy, safeStart.z);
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
      this.frontHoldTimer = 3.4;

      if (distToFront > 0.28) {
        this.mode = 'frontApproach';
        this.pendingJoyAfterApproach = true;
        this.pendingJoyDuration = 3.0;
      } else {
        this.mode = 'wander';
        this.pendingJoyAfterApproach = false;
        this.joyTimer = 3.0;
      }
      return;
    }

    this.joyTimer = 3.0;
    this.frontHoldTimer = Math.max(this.frontHoldTimer, 3.4);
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
      this.root.position.y + 0.56,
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
    const startAngle = playerYaw + 0.85;
    const tx = playerX + Math.sin(startAngle) * 1.75;
    const tz = playerZ + Math.cos(startAngle) * 1.75;
    const safe = resolveCollision(tx, tz, this.radius, playerY);
    const gy = getGroundHeight(safe.x, safe.z, playerY);
    this.root.position.set(safe.x, gy, safe.z);
    this.root.rotation.y = Math.atan2(playerX - safe.x, playerZ - safe.z);
    this.mode = 'wander';
    this.wanderPauseTimer = 0.85;
    this.frontHoldTimer = 0;
    this.pendingJoyAfterApproach = false;
    this.hasSpawned = true;
  }

  private pickCozyWanderTarget(
    playerX: number,
    playerY: number,
    playerZ: number,
    getGroundHeight: GroundHeightFn,
    resolveCollision: ResolveCollisionFn,
  ) {
    const pos = this.root.position;
    for (let attempt = 0; attempt < 8; attempt++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 1.45 + Math.random() * 2.15;
      const rawX = playerX + Math.sin(a) * rad;
      const rawZ = playerZ + Math.cos(a) * rad;
      const safe = resolveCollision(rawX, rawZ, this.radius, playerY);
      const gy = getGroundHeight(safe.x, safe.z, playerY);
      const distFromPlayer = Math.hypot(safe.x - playerX, safe.z - playerZ);
      const stepDist = Math.hypot(safe.x - pos.x, safe.z - pos.z);
      if (
        Math.abs(gy - playerY) < 1.2 &&
        distFromPlayer >= 1.32 &&
        stepDist >= 0.75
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
    if (this.frontHoldTimer > 0) {
      this.frontHoldTimer = Math.max(0, this.frontHoldTimer - dt);
    }

    // Blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (!this.isBlinking) {
        this.isBlinking = true;
        this.blinkTimer = 0.11;
      } else {
        this.isBlinking = false;
        this.blinkTimer = 2.2 + Math.random() * 2.4;
      }
    }

    // Sniff bursts & curious head glances
    this.sniffBurstTimer -= dt;
    if (this.sniffBurstTimer <= 0) {
      this.sniffActiveTimer = 0.58 + Math.random() * 0.35;
      this.sniffBurstTimer = 2.0 + Math.random() * 2.6;
    }
    if (this.sniffActiveTimer > 0) {
      this.sniffActiveTimer = Math.max(0, this.sniffActiveTimer - dt);
    }

    this.lookTimer -= dt;
    if (this.lookTimer <= 0) {
      this.lookTimer = 1.6 + Math.random() * 2.2;
      this.headTiltTarget = (Math.random() - 0.5) * 0.24;
      this.headYawTarget = (Math.random() - 0.5) * 0.42;
    }

    this.earFlickCooldown -= dt;
    if (this.earFlickCooldown <= 0) {
      this.earFlickCooldown = 1.8 + Math.random() * 2.5;
      if (Math.random() > 0.5) this.earFlickPhaseL = 1.0;
      else this.earFlickPhaseR = 1.0;
    }
    this.earFlickPhaseL = Math.max(0, this.earFlickPhaseL - dt * 5.2);
    this.earFlickPhaseR = Math.max(0, this.earFlickPhaseR - dt * 5.2);

    let isMoving = false;
    let moveSpeed = 0;

    if (!isPlayerClimbing) {
      const dxToPlayer = playerX - pos.x;
      const dzToPlayer = playerZ - pos.z;
      const distToPlayer = Math.hypot(dxToPlayer, dzToPlayer) || 0.001;
      const yawToPlayer = Math.atan2(dxToPlayer, dzToPlayer);

      const ZONE_LEAVE_RADIUS = 4.65;
      const CATCHUP_RESUME_RADIUS = 2.45;
      const MIN_SAFE_GAP = 1.24;

      if (this.mode === 'frontApproach') {
        // Dynamically track front-of-player target so pet always stands cleanly in front!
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
        if (rDist < 0.2) {
          this.mode = 'wander';
          this.wanderPauseTimer = 2.4;
          if (this.pendingJoyAfterApproach) {
            this.pendingJoyAfterApproach = false;
            this.joyTimer = this.pendingJoyDuration;
          }
          this.turnSmoothlyToward(yawToPlayer, dt, 16);
        } else {
          isMoving = true;
          moveSpeed = 5.6;
          const step = Math.min(rDist, moveSpeed * dt);
          const nx = pos.x + (rdx / rDist) * step;
          const nz = pos.z + (rdz / rDist) * step;
          const safe = resolveCollision(nx, nz, this.radius, pos.y);
          pos.x = safe.x;
          pos.z = safe.z;
          this.turnSmoothlyToward(Math.atan2(rdx, rdz), dt, 15);
        }
      } else {
        // Switch to follow only when player walks outside the cozy local zone
        if (distToPlayer > ZONE_LEAVE_RADIUS) {
          this.mode = 'catchup';
          this.frontHoldTimer = 0;
        } else if (this.mode === 'catchup' && distToPlayer <= CATCHUP_RESUME_RADIUS) {
          this.mode = 'wander';
          this.wanderPauseTimer = 0.8 + Math.random() * 1.1;
        }

        if (distToPlayer < MIN_SAFE_GAP) {
          // Gentle anti-overlap step aside if player steps right onto the pet
          const pushOut = Math.min(0.28, (MIN_SAFE_GAP - distToPlayer) * 1.15);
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
        }

        if (this.mode === 'catchup') {
          isMoving = true;
          const excess = Math.max(0, distToPlayer - 2.0);
          moveSpeed = THREE.MathUtils.clamp(2.5 + excess * 0.95, 2.5, 4.9);
          const step = Math.min(excess, moveSpeed * dt);
          const nx = pos.x + (dxToPlayer / distToPlayer) * step;
          const nz = pos.z + (dzToPlayer / distToPlayer) * step;
          const safe = resolveCollision(nx, nz, this.radius, pos.y);
          pos.x = safe.x;
          pos.z = safe.z;
          this.turnSmoothlyToward(yawToPlayer, dt, 12);
        } else if (this.joyTimer > 0 || this.frontHoldTimer > 0 || pauseWander) {
          // Politely stay facing the player right in front after interaction or while menu is open
          this.turnSmoothlyToward(yawToPlayer, dt, 12);
        } else {
          // Cozy "lon ton" free-wandering inside the player's zone!
          if (this.wanderPauseTimer > 0) {
            this.wanderPauseTimer -= dt;
            if (this.wanderPauseTimer <= 0) {
              this.pickCozyWanderTarget(
                playerX,
                playerY,
                playerZ,
                getGroundHeight,
                resolveCollision,
              );
            }
          } else {
            const wdx = this.targetX - pos.x;
            const wdz = this.targetZ - pos.z;
            const wDist = Math.hypot(wdx, wdz);
            if (wDist < 0.18) {
              this.wanderPauseTimer = 1.2 + Math.random() * 1.8;
              this.sniffActiveTimer = Math.max(this.sniffActiveTimer, 0.75);
            } else {
              isMoving = true;
              moveSpeed = 1.78;
              const step = Math.min(wDist, moveSpeed * dt);
              const nx = pos.x + (wdx / wDist) * step;
              const nz = pos.z + (wdz / wDist) * step;
              const safe = resolveCollision(nx, nz, this.radius, pos.y);
              const moved = Math.hypot(safe.x - pos.x, safe.z - pos.z);
              pos.x = safe.x;
              pos.z = safe.z;
              if (moved < step * 0.2) {
                // Blocked by obstacle -> pick a fresh spot on next pause
                this.wanderPauseTimer = 0.7 + Math.random() * 0.9;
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

    // -------------------------------------------------------------------------
    // ORGANIC ARTICULATED ANIMATION (Squash/Stretch, Spine, Limbs, Ears, Tail)
    // -------------------------------------------------------------------------
    let hipY = 0;
    let hipPitch = 0;
    let chestPitch = 0;
    let chestRoll = 0;
    let headPitch = 0;
    let headYaw = 0;
    let headRoll = 0;
    let squashY = 1;
    let squashXZ = 1;
    let earPitchL = 0;
    let earPitchR = 0;
    let earRoll = 0;
    let shadowScale = 1.0;
    let isHappy = false;

    let armL = 0;
    let armR = 0;
    let pawL = 0;
    let pawR = 0;
    let thighL = 0;
    let thighR = 0;
    let footL = 0;
    let footR = 0;

    let tailFreq = 3.2;
    let tailAmp = 0.22;
    let tailLift = 0.05;

    if (this.joyTimer > 0 && !isMoving) {
      // Celebratory upright mouse dance: bounces on hind feet & waves tiny front paws!
      isHappy = true;
      const danceT = elapsed * 11.2;
      const arc = Math.abs(Math.sin(danceT));
      const landingSquash = Math.max(0, 1 - arc * 3.2) * 0.12;
      hipY = arc * 0.28;
      hipPitch = -0.26 + Math.sin(danceT) * 0.08;
      chestPitch = -0.24 - Math.cos(danceT) * 0.08;
      chestRoll = Math.sin(danceT * 0.5) * 0.1;
      headPitch = 0.22 + Math.sin(danceT) * 0.08;
      headRoll = Math.sin(danceT * 0.5) * 0.14;
      squashY = 1 - landingSquash + arc * 0.08;
      squashXZ = 1 + landingSquash * 0.6 - arc * 0.04;

      armL = -0.65 + Math.sin(danceT * 1.5) * 0.48;
      armR = -0.65 - Math.sin(danceT * 1.5) * 0.48;
      pawL = 0.35;
      pawR = 0.35;
      thighL = 0.22 - arc * 0.28;
      thighR = 0.22 - arc * 0.28;
      footL = arc * 0.35;
      footR = arc * 0.35;

      earRoll = Math.sin(elapsed * 16) * 0.18;
      tailFreq = 13.5;
      tailAmp = 0.48;
      tailLift = 0.28;
      shadowScale = 1 - arc * 0.28;
    } else if (isMoving) {
      // Fluid mouse bounding/scurry gait with spine flex & soft landing squash
      this.walkPhase += dt * (9.5 + moveSpeed * 2.1);
      const p = this.walkPhase;
      const s = Math.sin(p);
      const c = Math.cos(p);
      const hop = Math.max(0, s);

      hipY = hop * 0.052;
      hipPitch = c * 0.14;
      chestPitch = -c * 0.16 + 0.06;
      chestRoll = Math.sin(p * 0.5) * 0.065;
      headPitch = c * 0.1 + 0.04;
      squashY = 1 + (hop - 0.35) * 0.09;
      squashXZ = 1 - (hop - 0.35) * 0.045;

      // Bounding quadruped stride: front pair slightly offset from hind pair
      armL = Math.sin(p + 0.2) * 0.65 - 0.12;
      armR = Math.sin(p + 0.85) * 0.65 - 0.12;
      pawL = Math.max(0, -Math.cos(p + 0.2)) * 0.45;
      pawR = Math.max(0, -Math.cos(p + 0.85)) * 0.45;

      thighL = Math.sin(p + Math.PI + 0.15) * 0.58 + 0.08;
      thighR = Math.sin(p + Math.PI + 0.75) * 0.58 + 0.08;
      footL = Math.max(0, Math.cos(p + 0.15)) * 0.48;
      footR = Math.max(0, Math.cos(p + 0.75)) * 0.48;

      const sprintFactor = THREE.MathUtils.clamp((moveSpeed - 1.8) / 3.5, 0, 1);
      earPitchL = -0.18 * sprintFactor + s * 0.06;
      earPitchR = -0.18 * sprintFactor - s * 0.06;
      tailFreq = 11.5;
      tailAmp = 0.32;
      tailLift = 0.18;
      shadowScale = 0.96 - hop * 0.12;
    } else {
      // Cozy breathing, nose-sniffing, curious head tilts & relaxed tail sway
      const breath = Math.sin(elapsed * 3.0);
      const sniffTwitch =
        this.sniffActiveTimer > 0 ? Math.sin(elapsed * 26.0) * 0.08 : 0;

      hipY = breath * 0.005;
      chestPitch = breath * 0.025 + (this.sniffActiveTimer > 0 ? 0.1 : 0);
      squashY = 1 + breath * 0.022;
      squashXZ = 1 - breath * 0.012;

      headPitch = breath * 0.03 + sniffTwitch;
      headYaw = this.headYawTarget;
      headRoll = this.headTiltTarget;

      earPitchL = Math.sin(this.earFlickPhaseL * Math.PI) * -0.26;
      earPitchR = Math.sin(this.earFlickPhaseR * Math.PI) * -0.26;
      earRoll = Math.sin(elapsed * 2.2) * 0.035;
      tailFreq = 2.8;
      tailAmp = 0.2;
      tailLift = 0.05 + breath * 0.04;
    }

    // Smoothly damp primary body & spine joints
    this.hipPivot.position.y = THREE.MathUtils.damp(this.hipPivot.position.y, hipY, 20, dt);
    this.hipPivot.rotation.x = THREE.MathUtils.damp(this.hipPivot.rotation.x, hipPitch, 16, dt);
    this.bodySquashGroup.scale.set(
      THREE.MathUtils.damp(this.bodySquashGroup.scale.x, squashXZ, 16, dt),
      THREE.MathUtils.damp(this.bodySquashGroup.scale.y, squashY, 16, dt),
      THREE.MathUtils.damp(this.bodySquashGroup.scale.z, squashXZ, 16, dt),
    );
    this.chestPivot.rotation.x = THREE.MathUtils.damp(this.chestPivot.rotation.x, chestPitch, 14, dt);
    this.chestPivot.rotation.z = THREE.MathUtils.damp(this.chestPivot.rotation.z, chestRoll, 14, dt);

    this.headPivot.rotation.x = THREE.MathUtils.damp(this.headPivot.rotation.x, headPitch, 12, dt);
    this.headPivot.rotation.y = THREE.MathUtils.damp(this.headPivot.rotation.y, headYaw, 7, dt);
    this.headPivot.rotation.z = THREE.MathUtils.damp(this.headPivot.rotation.z, headRoll, 7, dt);

    // Nose & whisker sniff animation
    const sniffPulse =
      this.sniffActiveTimer > 0
        ? Math.sin(elapsed * 30.0)
        : Math.sin(elapsed * 4.5) * 0.25;
    this.noseGroup.position.y = -0.015 + sniffPulse * 0.0045;
    this.whiskerPivotL.rotation.z = sniffPulse * 0.14;
    this.whiskerPivotR.rotation.z = -sniffPulse * 0.14;
    this.whiskerPivotL.rotation.y = sniffPulse * 0.08;
    this.whiskerPivotR.rotation.y = -sniffPulse * 0.08;

    // Ears
    this.leftEarPivot.rotation.x = THREE.MathUtils.damp(this.leftEarPivot.rotation.x, -0.08 + earPitchL, 18, dt);
    this.rightEarPivot.rotation.x = THREE.MathUtils.damp(this.rightEarPivot.rotation.x, -0.08 + earPitchR, 18, dt);
    this.leftEarPivot.rotation.z = -0.18 + earRoll;
    this.rightEarPivot.rotation.z = 0.18 - earRoll;

    // Articulated limbs
    const lk = 18;
    this.frontLeftArm.rotation.x = THREE.MathUtils.damp(this.frontLeftArm.rotation.x, armL, lk, dt);
    this.frontRightArm.rotation.x = THREE.MathUtils.damp(this.frontRightArm.rotation.x, armR, lk, dt);
    this.frontLeftPaw.rotation.x = THREE.MathUtils.damp(this.frontLeftPaw.rotation.x, pawL, lk, dt);
    this.frontRightPaw.rotation.x = THREE.MathUtils.damp(this.frontRightPaw.rotation.x, pawR, lk, dt);

    this.backLeftThigh.rotation.x = THREE.MathUtils.damp(this.backLeftThigh.rotation.x, thighL, lk, dt);
    this.backRightThigh.rotation.x = THREE.MathUtils.damp(this.backRightThigh.rotation.x, thighR, lk, dt);
    this.backLeftFoot.rotation.x = THREE.MathUtils.damp(this.backLeftFoot.rotation.x, footL, lk, dt);
    this.backRightFoot.rotation.x = THREE.MathUtils.damp(this.backRightFoot.rotation.x, footR, lk, dt);

    // 3-segment traveling-wave S-tail motion (positive rotation.x pitches -Z tail upward)
    const tPhase = elapsed * tailFreq;
    this.tailBasePivot.rotation.y = Math.sin(tPhase) * tailAmp;
    this.tailBasePivot.rotation.x = 0.2 + tailLift + Math.cos(tPhase * 0.8) * 0.05;
    this.tailMidPivot.rotation.y = Math.sin(tPhase - 0.9) * tailAmp * 1.12;
    this.tailMidPivot.rotation.x = 0.26 + Math.sin(tPhase - 0.5) * 0.07;
    this.tailTipPivot.rotation.y = Math.sin(tPhase - 1.8) * tailAmp * 1.22;
    this.tailTipPivot.rotation.x = -0.14 + Math.cos(tPhase - 1.2) * 0.08;

    this.shadowMesh.scale.setScalar(shadowScale);

    // Eyes blink & happy expression
    for (let i = 0; i < this.openEyes.length; i++) {
      this.openEyes[i].visible = !isHappy;
      this.happyEyes[i].visible = isHappy;
      if (!isHappy) {
        const targetEyeY = this.isBlinking ? 0.1 : 1.0;
        this.openEyes[i].scale.y = THREE.MathUtils.damp(
          this.openEyes[i].scale.y,
          targetEyeY,
          28,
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
