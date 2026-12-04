import * as THREE from 'three';
import { createToonMaterial, getBlobShadowTexture } from '../engine/materials';

type GroundHeightFn = (x: number, z: number, currentY?: number) => number;
type ResolveCollisionFn = (
  x: number,
  z: number,
  actorRadius?: number,
  currentY?: number,
) => { x: number; z: number };

interface DucklingRig {
  root: THREE.Group;
  shadow: THREE.Mesh;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  footL: THREE.Group;
  footR: THREE.Group;
  worldX: number;
  worldY: number;
  worldZ: number;
  worldYaw: number;
  waddlePhase: number;
  scale: number;
}

const DUCK_TRAIL_CAP = 72;
const DUCK_TRAIL_SAMPLE_STEP = 0.04;
const DUCK_SPACING_BASE = 0.46;
const DUCK_SPACING_STEP = 0.36;

/**
 * Articulated 3D Pet Companions:
 * - "Chuột Bé" (`pet_mouse`) & "Chuột Bé Chíp" (`pet_chip`)
 * - "Khỉ Chuối" (`pet_banana_monkey`): idle banana-eating animation when standing still
 * - "Đàn Vịt Lon Ton" (`pet_duck_family`): Mother duck + 4 ducklings walking in a neat line
 *
 * `rayTargets` strictly includes visible body meshes only (exact silhouette click).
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

  // Species-specific optional pivots
  private monkeyJawGroup: THREE.Group | null = null;
  private readonly ducklingsContainer = new THREE.Group();
  private readonly ducklings: DucklingRig[] = [];

  // Preallocated trail ring buffer for Duckling line-following (zero GC in update)
  private readonly trailX = new Float32Array(DUCK_TRAIL_CAP);
  private readonly trailZ = new Float32Array(DUCK_TRAIL_CAP);
  private readonly trailYaw = new Float32Array(DUCK_TRAIL_CAP);
  private readonly trailDist = new Float32Array(DUCK_TRAIL_CAP);
  private trailHead = 0;
  private trailCount = 0;
  private trailTotalDist = 0;
  private lastSampleX = 0;
  private lastSampleZ = 0;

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
    this.root.add(this.ducklingsContainer);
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
    this.monkeyJawGroup = null;
    this.ducklings.length = 0;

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
      this.ducklingsContainer,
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

    this.hipPivot.position.set(0, 0, 0);
    this.hipPivot.rotation.set(0, 0, 0);
    this.shadowMesh.scale.setScalar(1);
  }

  private buildPetMesh(petId: string) {
    this.clearBody();
    this.currentPetId = petId;

    if (petId === 'pet_banana_monkey') {
      this.buildMonkeyMesh();
      return;
    }

    if (petId === 'pet_duck_family') {
      this.buildDuckFamilyMesh();
      this.seedDuckTrail();
      return;
    }

    this.buildMouseMesh(petId);
  }

  private buildMouseMesh(petId: string) {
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

    const bellyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 16, 12),
      bellyMat,
    );
    bellyMesh.scale.set(0.9, 0.58, 1.18);
    bellyMesh.position.set(0, 0.105, 0.015);
    this.bodySquashGroup.add(bellyMesh);

    // 2. ARTICULATED CHEST / SPINE PIVOT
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

    const mouthArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.018, 0.0045, 6, 10, Math.PI),
      whiskerMat,
    );
    mouthArc.rotation.x = Math.PI + 0.2;
    mouthArc.position.set(0, -0.048, 0.146);
    this.headPivot.add(mouthArc);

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

    // 4. ARTICULATED LIMBS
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

    // 5. 3-SEGMENT FLUID ARTICULATED TAIL
    const createTailSegGeo = (rBase: number, rTip: number, len: number) => {
      const geo = new THREE.CylinderGeometry(rTip, rBase, len, 12);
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

    this.bodySquashGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        this.rayTargets.push(obj);
      }
    });
  }

  /**
   * Cute "Khỉ Chuối" (Banana Monkey):
   * Warm cocoa fur, peach-cream face/belly/ears, curled monkey tail,
   * holding a peeled bright yellow banana that it munches happily when standing still!
   */
  private buildMonkeyMesh() {
    const furMat = createToonMaterial('#9A5B32');
    const furDarkMat = createToonMaterial('#7C4523');
    const skinMat = createToonMaterial('#FAD8B4');
    const earInnerMat = createToonMaterial('#F4BE91');
    const cheekMat = createToonMaterial('#F9A8D4');
    const eyeMat = createToonMaterial('#1F1613');
    const glintMat = createToonMaterial('#FFFFFF');
    const mouthMat = createToonMaterial('#5B3420');
    const bananaMat = createToonMaterial('#FACC15');
    const bananaShadeMat = createToonMaterial('#EAB308');
    const bananaFruitMat = createToonMaterial('#FEF9C3');
    const bananaStemMat = createToonMaterial('#5C3A21');

    // Shadow slightly wider for upright monkey pose
    this.shadowMesh.scale.setScalar(1.08);

    // 1. ROUNDED COMPACT MONKEY TORSO
    const torso = new THREE.Mesh(
      new THREE.SphereGeometry(0.148, 20, 16),
      furMat,
    );
    torso.scale.set(0.96, 1.15, 0.9);
    torso.position.set(0, 0.215, -0.01);
    this.bodySquashGroup.add(torso);

    const belly = new THREE.Mesh(
      new THREE.SphereGeometry(0.112, 16, 12),
      skinMat,
    );
    belly.scale.set(0.92, 1.08, 0.56);
    belly.position.set(0, 0.215, 0.068);
    this.bodySquashGroup.add(belly);

    // 2. CHEST & HEAD PIVOTS
    this.chestPivot.position.set(0, 0.26, 0.01);
    this.bodySquashGroup.add(this.chestPivot);

    this.neckPivot.position.set(0, 0.115, 0.012);
    this.chestPivot.add(this.neckPivot);

    this.headPivot.position.set(0, 0.068, 0.016);
    this.neckPivot.add(this.headPivot);

    // Cranium + cute fluffy top tuft
    const cranium = new THREE.Mesh(
      new THREE.SphereGeometry(0.152, 22, 18),
      furMat,
    );
    cranium.scale.set(1.04, 0.96, 0.98);
    this.headPivot.add(cranium);

    const tuftMain = new THREE.Mesh(
      new THREE.ConeGeometry(0.036, 0.078, 10),
      furDarkMat,
    );
    tuftMain.position.set(0, 0.158, 0.012);
    tuftMain.rotation.x = 0.26;
    this.headPivot.add(tuftMain);

    const tuftSide = new THREE.Mesh(
      new THREE.ConeGeometry(0.025, 0.056, 8),
      furMat,
    );
    tuftSide.position.set(0.025, 0.148, 0.022);
    tuftSide.rotation.z = -0.35;
    tuftSide.rotation.x = 0.2;
    this.headPivot.add(tuftSide);

    // Heart-shaped peach-cream face mask (two brow arches + wide lower muzzle)
    for (const side of [-1, 1]) {
      const eyeMask = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 14, 12),
        skinMat,
      );
      eyeMask.scale.set(0.92, 0.98, 0.45);
      eyeMask.position.set(side * 0.048, 0.018, 0.116);
      eyeMask.rotation.y = side * 0.15;
      this.headPivot.add(eyeMask);

      const cheekBlush = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 10, 8),
        cheekMat,
      );
      cheekBlush.scale.set(1.15, 0.68, 0.32);
      cheekBlush.position.set(side * 0.095, -0.024, 0.122);
      cheekBlush.rotation.y = side * 0.48;
      this.headPivot.add(cheekBlush);
    }

    // Muzzle / chewing jaw sub-group (animates subtly while eating banana!)
    const jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.038, 0.118);
    this.headPivot.add(jawGroup);
    this.monkeyJawGroup = jawGroup;

    const muzzle = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 16, 12),
      skinMat,
    );
    muzzle.scale.set(1.18, 0.78, 0.68);
    jawGroup.add(muzzle);

    // Cute monkey nostrils
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(
        new THREE.SphereGeometry(0.011, 8, 6),
        mouthMat,
      );
      nostril.scale.set(1.0, 0.75, 0.6);
      nostril.position.set(side * 0.018, 0.022, 0.056);
      jawGroup.add(nostril);
    }

    // Cheerful monkey smile
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.0055, 6, 14, Math.PI),
      mouthMat,
    );
    smile.rotation.x = Math.PI + 0.16;
    smile.position.set(0, -0.012, 0.056);
    jawGroup.add(smile);

    // Expressive eyes + happy ^ ^ arcs
    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.056, 0.026, 0.144);
      eyeGroup.rotation.y = side * 0.14;
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 14, 12),
        eyeMat,
      );
      const glintMain = new THREE.Mesh(
        new THREE.SphereGeometry(0.0095, 8, 6),
        glintMat,
      );
      glintMain.position.set(0.006, 0.01, 0.022);
      const glintSub = new THREE.Mesh(
        new THREE.SphereGeometry(0.0045, 6, 5),
        glintMat,
      );
      glintSub.position.set(-0.006, -0.006, 0.023);
      eyeGroup.add(ball, glintMain, glintSub);
      this.headPivot.add(eyeGroup);
      this.openEyes.push(eyeGroup);

      const happyArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.023, 0.006, 6, 12, Math.PI),
        eyeMat,
      );
      happyArc.position.set(side * 0.056, 0.024, 0.152);
      happyArc.rotation.y = side * 0.14;
      happyArc.visible = false;
      this.headPivot.add(happyArc);
      this.happyEyes.push(happyArc);
    }

    // Classic Big Round Monkey Ears (sitting out on sides of cranium)
    const buildMonkeyEar = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.136, 0.015, -0.005);
      pivot.rotation.set(0, side * 0.16, 0);

      const outer = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 16, 12),
        furMat,
      );
      outer.scale.set(0.95, 1.0, 0.34);
      outer.position.set(side * 0.026, 0, 0);

      const inner = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 12, 10),
        earInnerMat,
      );
      inner.scale.set(0.92, 0.96, 0.24);
      inner.position.set(side * 0.026, 0, 0.012);

      pivot.add(outer, inner);
      this.headPivot.add(pivot);
    };
    buildMonkeyEar(-1, this.leftEarPivot);
    buildMonkeyEar(1, this.rightEarPivot);

    // 3. LONG NIMBLE MONKEY ARMS & RIGHT PAW HOLDING PEELED BANANA
    const buildMonkeyArm = (
      side: -1 | 1,
      shoulderPivot: THREE.Group,
      pawPivot: THREE.Group,
    ) => {
      shoulderPivot.position.set(side * 0.125, 0.052, 0.018);
      const armMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.032, 0.112, 6, 10),
        furDarkMat,
      );
      armMesh.position.set(0, -0.068, 0.008);
      shoulderPivot.add(armMesh);

      pawPivot.position.set(0, -0.136, 0.016);
      const paw = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 12, 10),
        skinMat,
      );
      paw.scale.set(0.95, 0.85, 1.12);
      paw.position.set(0, -0.01, 0.01);
      pawPivot.add(paw);
      shoulderPivot.add(pawPivot);
      this.chestPivot.add(shoulderPivot);
    };
    buildMonkeyArm(-1, this.frontLeftArm, this.frontLeftPaw);
    buildMonkeyArm(1, this.frontRightArm, this.frontRightPaw);

    // Sculpted Curved Yellow Banana held in right paw!
    const bananaGroup = new THREE.Group();
    bananaGroup.position.set(-0.012, -0.006, 0.034);
    bananaGroup.rotation.set(0.18, 0.12, 0.15);

    const bananaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.065, -0.018),
      new THREE.Vector3(0, -0.018, 0.012),
      new THREE.Vector3(0, 0.038, 0.018),
      new THREE.Vector3(0, 0.082, -0.004),
    ]);
    const bananaBody = new THREE.Mesh(
      new THREE.TubeGeometry(bananaCurve, 14, 0.022, 10, false),
      bananaMat,
    );
    bananaGroup.add(bananaBody);

    // Bottom dark stem nub
    const stemNub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.013, 0.026, 8),
      bananaStemMat,
    );
    stemNub.position.set(0, -0.075, -0.024);
    stemNub.rotation.x = 0.55;
    bananaGroup.add(stemNub);

    // Exposed cream fruit tip at top so it looks freshly peeled & ready to munch!
    const fruitTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.018, 0.044, 10),
      bananaFruitMat,
    );
    fruitTip.position.set(0, 0.098, -0.012);
    fruitTip.rotation.x = -0.35;
    bananaGroup.add(fruitTip);

    // 3 flared peeled banana peel petals around top
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.4;
      const peelPivot = new THREE.Group();
      peelPivot.position.set(0, 0.074, 0.0);
      peelPivot.rotation.y = ang;
      const petal = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.009, 0.032, 4, 6),
        bananaShadeMat,
      );
      petal.position.set(0, -0.006, 0.022);
      petal.rotation.x = 1.05;
      peelPivot.add(petal);
      bananaGroup.add(peelPivot);
    }

    this.frontRightPaw.add(bananaGroup);

    // 4. HIND LEGS & FEET
    const buildMonkeyLeg = (
      side: -1 | 1,
      thighPivot: THREE.Group,
      footPivot: THREE.Group,
    ) => {
      thighPivot.position.set(side * 0.088, 0.125, -0.01);
      const thigh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.036, 0.065, 6, 10),
        furDarkMat,
      );
      thigh.position.set(0, -0.042, 0.006);
      thighPivot.add(thigh);

      footPivot.position.set(0, -0.095, 0.012);
      const foot = new THREE.Mesh(
        new THREE.SphereGeometry(0.034, 12, 10),
        skinMat,
      );
      foot.scale.set(0.9, 0.58, 1.48);
      foot.position.set(0, -0.01, 0.026);
      footPivot.add(foot);
      thighPivot.add(footPivot);
      this.bodySquashGroup.add(thighPivot);
    };
    buildMonkeyLeg(-1, this.backLeftThigh, this.backLeftFoot);
    buildMonkeyLeg(1, this.backRightThigh, this.backRightFoot);

    // 5. LONG CURLED MONKEY TAIL (3 segments curling playfully upward)
    const createTailSegGeo = (rBase: number, rTip: number, len: number) => {
      const geo = new THREE.CylinderGeometry(rTip, rBase, len, 10);
      geo.translate(0, len * 0.5, 0);
      geo.rotateX(-Math.PI / 2);
      return geo;
    };

    const seg1Len = 0.13;
    const seg2Len = 0.125;
    const seg3Len = 0.105;

    this.tailBasePivot.position.set(0, 0.145, -0.125);
    this.bodySquashGroup.add(this.tailBasePivot);

    const tRoot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), furDarkMat);
    const tSeg1 = new THREE.Mesh(
      createTailSegGeo(0.022, 0.018, seg1Len),
      furDarkMat,
    );
    this.tailBasePivot.add(tRoot, tSeg1);

    this.tailMidPivot.position.set(0, 0, -(seg1Len - 0.004));
    this.tailBasePivot.add(this.tailMidPivot);

    const tMidBall = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), furDarkMat);
    const tSeg2 = new THREE.Mesh(
      createTailSegGeo(0.018, 0.015, seg2Len),
      furMat,
    );
    this.tailMidPivot.add(tMidBall, tSeg2);

    this.tailTipPivot.position.set(0, 0, -(seg2Len - 0.004));
    this.tailMidPivot.add(this.tailTipPivot);

    const tTipBall = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), furMat);
    const tSeg3 = new THREE.Mesh(
      createTailSegGeo(0.015, 0.012, seg3Len),
      furMat,
    );
    const tEndPuff = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 10, 8),
      skinMat,
    );
    tEndPuff.position.set(0, 0, -seg3Len);
    this.tailTipPivot.add(tTipBall, tSeg3, tEndPuff);

    this.bodySquashGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        this.rayTargets.push(obj);
      }
    });
  }

  /**
   * Cute "Đàn Vịt Lon Ton":
   * - Momma Duck (`bodySquashGroup`): creamy white plump duck with orange bill,
   *   tiny top feather tuft, articulated flapping wings, and orange webbed feet.
   * - 4 Fluffy Yellow Ducklings (`this.ducklings`): queued neatly along Momma's
   *   movement trail so they walk in an adorable single-file parade!
   */
  private buildDuckFamilyMesh() {
    const whiteMat = createToonMaterial('#FFFDF5');
    const creamShadeMat = createToonMaterial('#EFE7D6');
    const billMat = createToonMaterial('#FB923C');
    const footMat = createToonMaterial('#F97316');
    const cheekMat = createToonMaterial('#FBB6CE');
    const eyeMat = createToonMaterial('#1F1613');
    const glintMat = createToonMaterial('#FFFFFF');

    this.shadowMesh.scale.setScalar(1.06);

    // 1. MOMMA DUCK PLUMP BODY
    const duckProfile = [
      new THREE.Vector2(0.001, -0.21),
      new THREE.Vector2(0.055, -0.19),
      new THREE.Vector2(0.145, -0.12),
      new THREE.Vector2(0.168, -0.02),
      new THREE.Vector2(0.155, 0.09),
      new THREE.Vector2(0.112, 0.16),
      new THREE.Vector2(0.001, 0.185),
    ];
    const duckGeo = new THREE.LatheGeometry(duckProfile, 22);
    duckGeo.rotateX(Math.PI / 2);
    const duckBody = new THREE.Mesh(duckGeo, whiteMat);
    duckBody.scale.set(1.02, 0.92, 1.0);
    duckBody.position.set(0, 0.185, -0.015);
    this.bodySquashGroup.add(duckBody);

    // Perky feathered duck tail pointing upward at rear
    this.tailBasePivot.position.set(0, 0.21, -0.185);
    this.bodySquashGroup.add(this.tailBasePivot);

    const tailFeather = new THREE.Mesh(
      new THREE.ConeGeometry(0.052, 0.125, 10),
      whiteMat,
    );
    tailFeather.rotation.x = -0.82;
    tailFeather.position.set(0, 0.032, -0.032);
    this.tailBasePivot.add(tailFeather);

    // 2. CHEST, NECK & HEAD
    this.chestPivot.position.set(0, 0.215, 0.075);
    this.bodySquashGroup.add(this.chestPivot);

    const chestPuff = new THREE.Mesh(
      new THREE.SphereGeometry(0.122, 16, 12),
      creamShadeMat,
    );
    chestPuff.scale.set(0.95, 0.88, 0.86);
    chestPuff.position.set(0, 0.01, 0.042);
    this.chestPivot.add(chestPuff);

    this.neckPivot.position.set(0, 0.095, 0.035);
    this.chestPivot.add(this.neckPivot);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.076, 0.095, 14),
      whiteMat,
    );
    neck.position.set(0, 0.025, 0);
    this.neckPivot.add(neck);

    this.headPivot.position.set(0, 0.095, 0.012);
    this.neckPivot.add(this.headPivot);

    const cranium = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 20, 16),
      whiteMat,
    );
    cranium.scale.set(1.02, 0.96, 1.02);
    this.headPivot.add(cranium);

    // Cute little crown feather curl on Momma's head
    const tuft1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 10, 8),
      whiteMat,
    );
    tuft1.scale.set(0.75, 1.3, 1.1);
    tuft1.position.set(0, 0.122, -0.008);
    tuft1.rotation.x = -0.35;
    this.headPivot.add(tuft1);

    // Broad Cute Orange Duck Bill
    const upperBill = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 16, 12),
      billMat,
    );
    upperBill.scale.set(1.12, 0.38, 1.38);
    upperBill.position.set(0, -0.018, 0.132);
    this.headPivot.add(upperBill);

    const lowerBill = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 10),
      footMat,
    );
    lowerBill.scale.set(1.02, 0.28, 1.24);
    lowerBill.position.set(0, -0.033, 0.124);
    this.headPivot.add(lowerBill);

    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 10, 8),
        cheekMat,
      );
      blush.scale.set(1.15, 0.65, 0.35);
      blush.position.set(side * 0.088, -0.018, 0.082);
      blush.rotation.y = side * 0.56;
      this.headPivot.add(blush);

      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.068, 0.024, 0.095);
      eyeGroup.rotation.y = side * 0.25;
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 14, 12),
        eyeMat,
      );
      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.008, 8, 6),
        glintMat,
      );
      glint.position.set(0.005, 0.008, 0.018);
      eyeGroup.add(ball, glint);
      this.headPivot.add(eyeGroup);
      this.openEyes.push(eyeGroup);

      const happyArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.02, 0.0052, 6, 12, Math.PI),
        eyeMat,
      );
      happyArc.position.set(side * 0.068, 0.022, 0.104);
      happyArc.rotation.y = side * 0.25;
      happyArc.visible = false;
      this.headPivot.add(happyArc);
      this.happyEyes.push(happyArc);
    }

    // 3. ARTICULATED DUCK WINGS (mounted on frontLeftArm / frontRightArm pivots)
    const buildWing = (side: -1 | 1, wingPivot: THREE.Group) => {
      wingPivot.position.set(side * 0.148, 0.005, -0.065);
      const wingMain = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 14, 12),
        creamShadeMat,
      );
      wingMain.scale.set(0.32, 0.72, 1.38);
      wingMain.position.set(side * 0.022, -0.022, -0.032);
      wingMain.rotation.x = 0.12;
      wingPivot.add(wingMain);
      this.chestPivot.add(wingPivot);
    };
    buildWing(-1, this.frontLeftArm);
    buildWing(1, this.frontRightArm);

    // 4. ORANGE WEBBED FEET
    const buildDuckFoot = (
      side: -1 | 1,
      legPivot: THREE.Group,
      footPivot: THREE.Group,
    ) => {
      legPivot.position.set(side * 0.072, 0.088, -0.02);
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.015, 0.068, 8),
        footMat,
      );
      leg.position.set(0, -0.034, 0);
      legPivot.add(leg);

      footPivot.position.set(0, -0.072, 0);
      const web = new THREE.Mesh(
        new THREE.ConeGeometry(0.048, 0.072, 4),
        footMat,
      );
      web.rotation.x = -Math.PI / 2;
      web.rotation.z = Math.PI / 4;
      web.scale.set(1.15, 1.0, 0.26);
      web.position.set(0, -0.005, 0.026);
      footPivot.add(web);
      legPivot.add(footPivot);
      this.bodySquashGroup.add(legPivot);
    };
    buildDuckFoot(-1, this.backLeftThigh, this.backLeftFoot);
    buildDuckFoot(1, this.backRightThigh, this.backRightFoot);

    this.bodySquashGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        this.rayTargets.push(obj);
      }
    });

    // 5. FOUR CUTE YELLOW DUCKLINGS WALKING IN A LINE!
    const chickYellowMat = createToonMaterial('#FDE047');
    const chickBellyMat = createToonMaterial('#FEF9C3');
    const chickBillMat = createToonMaterial('#FB923C');
    const chickFootMat = createToonMaterial('#F97316');
    const chickShadowTex = getBlobShadowTexture();

    const scales = [0.49, 0.46, 0.44, 0.42];
    for (let i = 0; i < 4; i++) {
      const duckRoot = new THREE.Group();
      const s = scales[i];

      const shadowGeo = new THREE.PlaneGeometry(0.42 * (s / 0.46), 0.42 * (s / 0.46));
      shadowGeo.rotateX(-Math.PI / 2);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: chickShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      });
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.y = 0.012;
      shadow.renderOrder = 2;
      duckRoot.add(shadow);

      const bodyGroup = new THREE.Group();
      bodyGroup.scale.setScalar(s);
      duckRoot.add(bodyGroup);

      const cBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.165, 16, 12),
        chickYellowMat,
      );
      cBody.scale.set(0.96, 0.88, 1.15);
      cBody.position.set(0, 0.16, -0.01);
      bodyGroup.add(cBody);

      const cBelly = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 10),
        chickBellyMat,
      );
      cBelly.scale.set(0.9, 0.75, 0.9);
      cBelly.position.set(0, 0.135, 0.06);
      bodyGroup.add(cBelly);

      const cTail = new THREE.Mesh(
        new THREE.ConeGeometry(0.052, 0.1, 8),
        chickYellowMat,
      );
      cTail.rotation.x = -0.9;
      cTail.position.set(0, 0.21, -0.175);
      bodyGroup.add(cTail);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.31, 0.085);
      bodyGroup.add(headGroup);

      const cHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.132, 16, 14),
        chickYellowMat,
      );
      headGroup.add(cHead);

      const cTuft = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 8, 6),
        chickYellowMat,
      );
      cTuft.scale.set(0.75, 1.35, 1.0);
      cTuft.position.set(0, 0.135, 0);
      headGroup.add(cTuft);

      const cBill = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 12, 10),
        chickBillMat,
      );
      cBill.scale.set(1.12, 0.42, 1.28);
      cBill.position.set(0, -0.022, 0.132);
      headGroup.add(cBill);

      for (const side of [-1, 1]) {
        const cEye = new THREE.Mesh(
          new THREE.SphereGeometry(0.025, 10, 8),
          eyeMat,
        );
        cEye.position.set(side * 0.072, 0.024, 0.105);
        headGroup.add(cEye);

        const cGlint = new THREE.Mesh(
          new THREE.SphereGeometry(0.009, 6, 5),
          glintMat,
        );
        cGlint.position.set(side * 0.076, 0.032, 0.126);
        headGroup.add(cGlint);

        const cCheek = new THREE.Mesh(
          new THREE.SphereGeometry(0.024, 8, 6),
          cheekMat,
        );
        cCheek.scale.set(1.15, 0.65, 0.35);
        cCheek.position.set(side * 0.095, -0.018, 0.085);
        cCheek.rotation.y = side * 0.55;
        headGroup.add(cCheek);
      }

      const wingL = new THREE.Group();
      wingL.position.set(-0.145, 0.18, -0.01);
      const wingLMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 10, 8),
        chickYellowMat,
      );
      wingLMesh.scale.set(0.35, 0.72, 1.25);
      wingLMesh.position.set(-0.018, -0.012, -0.015);
      wingL.add(wingLMesh);
      bodyGroup.add(wingL);

      const wingR = new THREE.Group();
      wingR.position.set(0.145, 0.18, -0.01);
      const wingRMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 10, 8),
        chickYellowMat,
      );
      wingRMesh.scale.set(0.35, 0.72, 1.25);
      wingRMesh.position.set(0.018, -0.012, -0.015);
      wingR.add(wingRMesh);
      bodyGroup.add(wingR);

      const footL = new THREE.Group();
      footL.position.set(-0.068, 0.05, 0.01);
      const footLWeb = new THREE.Mesh(
        new THREE.ConeGeometry(0.048, 0.076, 4),
        chickFootMat,
      );
      footLWeb.rotation.x = -Math.PI / 2;
      footLWeb.rotation.z = Math.PI / 4;
      footLWeb.scale.set(1.15, 1.0, 0.3);
      footLWeb.position.set(0, -0.032, 0.02);
      footL.add(footLWeb);
      bodyGroup.add(footL);

      const footR = new THREE.Group();
      footR.position.set(0.068, 0.05, 0.01);
      const footRWeb = new THREE.Mesh(
        new THREE.ConeGeometry(0.048, 0.076, 4),
        chickFootMat,
      );
      footRWeb.rotation.x = -Math.PI / 2;
      footRWeb.rotation.z = Math.PI / 4;
      footRWeb.scale.set(1.15, 1.0, 0.3);
      footRWeb.position.set(0, -0.032, 0.02);
      footR.add(footRWeb);
      bodyGroup.add(footR);

      bodyGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          this.rayTargets.push(obj);
        }
      });

      this.ducklingsContainer.add(duckRoot);
      this.ducklings.push({
        root: duckRoot,
        shadow,
        bodyGroup,
        headGroup,
        wingL,
        wingR,
        footL,
        footR,
        worldX: this.root.position.x,
        worldY: this.root.position.y,
        worldZ: this.root.position.z,
        worldYaw: this.root.rotation.y,
        waddlePhase: i * 1.15,
        scale: s,
      });
    }
  }

  /**
   * Initializes breadcrumb trail in a tidy single-file queue behind Momma Duck.
   */
  private seedDuckTrail() {
    if (this.currentPetId !== 'pet_duck_family' || this.ducklings.length === 0) {
      return;
    }
    const px = this.root.position.x;
    const py = this.root.position.y;
    const pz = this.root.position.z;
    const yaw = this.root.rotation.y;
    const backX = -Math.sin(yaw);
    const backZ = -Math.cos(yaw);

    // Seed points from tail -> Momma (increasing distance)
    const span = 2.4;
    const samples = 48;
    this.trailHead = 0;
    this.trailCount = 0;
    for (let i = 0; i < samples; i++) {
      const frac = 1 - i / (samples - 1); // 1 -> 0
      const distBack = frac * span;
      const distProg = span - distBack;
      const idx = i % DUCK_TRAIL_CAP;
      this.trailX[idx] = px + backX * distBack;
      this.trailZ[idx] = pz + backZ * distBack;
      this.trailYaw[idx] = yaw;
      this.trailDist[idx] = distProg;
      this.trailHead = idx;
      this.trailCount = i + 1;
    }
    this.trailTotalDist = span;
    this.lastSampleX = px;
    this.lastSampleZ = pz;

    for (let k = 0; k < this.ducklings.length; k++) {
      const d = this.ducklings[k];
      const offset = DUCK_SPACING_BASE + k * DUCK_SPACING_STEP;
      d.worldX = px + backX * offset;
      d.worldY = py;
      d.worldZ = pz + backZ * offset;
      d.worldYaw = yaw;
      d.root.position.set(0, 0, -offset);
      d.root.rotation.y = 0;
    }
  }

  private pushDuckTrailSample(x: number, z: number, yaw: number, segDist: number) {
    this.trailTotalDist += segDist;
    this.trailHead = (this.trailHead + 1) % DUCK_TRAIL_CAP;
    this.trailX[this.trailHead] = x;
    this.trailZ[this.trailHead] = z;
    this.trailYaw[this.trailHead] = yaw;
    this.trailDist[this.trailHead] = this.trailTotalDist;
    if (this.trailCount < DUCK_TRAIL_CAP) {
      this.trailCount++;
    }
    this.lastSampleX = x;
    this.lastSampleZ = z;
  }

  private sampleDuckTrailAtDist(
    targetDist: number,
    fallbackX: number,
    fallbackZ: number,
    fallbackYaw: number,
    out: { x: number; z: number; yaw: number },
  ) {
    if (this.trailCount === 0) {
      out.x = fallbackX;
      out.z = fallbackZ;
      out.yaw = fallbackYaw;
      return;
    }

    // Walk backward from newest sample (trailHead) toward older samples
    let newerIdx = this.trailHead;
    if (targetDist >= this.trailDist[newerIdx]) {
      out.x = this.trailX[newerIdx];
      out.z = this.trailZ[newerIdx];
      out.yaw = this.trailYaw[newerIdx];
      return;
    }

    for (let step = 1; step < this.trailCount; step++) {
      const olderIdx =
        (this.trailHead - step + DUCK_TRAIL_CAP) % DUCK_TRAIL_CAP;
      const dNew = this.trailDist[newerIdx];
      const dOld = this.trailDist[olderIdx];
      if (targetDist >= dOld) {
        const span = Math.max(0.0001, dNew - dOld);
        const t = THREE.MathUtils.clamp((targetDist - dOld) / span, 0, 1);
        out.x = this.trailX[olderIdx] + (this.trailX[newerIdx] - this.trailX[olderIdx]) * t;
        out.z = this.trailZ[olderIdx] + (this.trailZ[newerIdx] - this.trailZ[olderIdx]) * t;
        let diffYaw = this.trailYaw[newerIdx] - this.trailYaw[olderIdx];
        while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
        while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
        out.yaw = this.trailYaw[olderIdx] + diffYaw * t;
        return;
      }
      newerIdx = olderIdx;
    }

    // Fallback to oldest sample
    out.x = this.trailX[newerIdx];
    out.z = this.trailZ[newerIdx];
    out.yaw = this.trailYaw[newerIdx];
  }

  private readonly _trailSample = { x: 0, z: 0, yaw: 0 };

  private updateDucklings(
    dt: number,
    elapsed: number,
    playerY: number,
    mommaMoving: boolean,
    mommaSpeed: number,
    getGroundHeight: GroundHeightFn,
  ) {
    if (this.currentPetId !== 'pet_duck_family' || this.ducklings.length === 0) {
      return;
    }
    const pos = this.root.position;
    const segMoved = Math.hypot(
      pos.x - this.lastSampleX,
      pos.z - this.lastSampleZ,
    );
    if (segMoved >= DUCK_TRAIL_SAMPLE_STEP) {
      this.pushDuckTrailSample(pos.x, pos.z, this.root.rotation.y, segMoved);
    }

    const rootYaw = this.root.rotation.y;
    const cosY = Math.cos(rootYaw);
    const sinY = Math.sin(rootYaw);
    const isMommaHappy = this.joyTimer > 0 && !mommaMoving;

    for (let k = 0; k < this.ducklings.length; k++) {
      const d = this.ducklings[k];
      const targetDist =
        this.trailTotalDist - (DUCK_SPACING_BASE + k * DUCK_SPACING_STEP);
      this.sampleDuckTrailAtDist(
        targetDist,
        d.worldX,
        d.worldZ,
        rootYaw,
        this._trailSample,
      );

      const prevX = d.worldX;
      const prevZ = d.worldZ;
      d.worldX = THREE.MathUtils.damp(d.worldX, this._trailSample.x, 15, dt);
      d.worldZ = THREE.MathUtils.damp(d.worldZ, this._trailSample.z, 15, dt);

      let yawDiff = this._trailSample.yaw - d.worldYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      d.worldYaw += yawDiff * Math.min(1, dt * 13);

      const gy = getGroundHeight(d.worldX, d.worldZ, playerY);
      d.worldY = THREE.MathUtils.damp(d.worldY, gy, 20, dt);

      // Transform world position into Momma's local group coordinates
      const dx = d.worldX - pos.x;
      const dy = d.worldY - pos.y;
      const dz = d.worldZ - pos.z;
      const lx = dx * cosY - dz * sinY;
      const lz = dx * sinY + dz * cosY;

      d.root.position.set(lx, dy, lz);
      d.root.rotation.y = d.worldYaw - rootYaw;

      const chickSpeed = dt > 0 ? Math.hypot(d.worldX - prevX, d.worldZ - prevZ) / dt : 0;
      const isWaddling = mommaMoving || chickSpeed > 0.14;

      if (isMommaHappy) {
        const dance = elapsed * 10.6 - k * 0.55;
        const hop = Math.abs(Math.sin(dance));
        d.bodyGroup.position.y = hop * 0.12;
        d.bodyGroup.rotation.z = Math.sin(dance * 0.5) * 0.14;
        d.wingL.rotation.z = 0.55 + Math.sin(dance * 1.4) * 0.45;
        d.wingR.rotation.z = -0.55 - Math.sin(dance * 1.4) * 0.45;
        d.footL.rotation.x = hop * 0.35;
        d.footR.rotation.x = hop * 0.35;
        d.headGroup.rotation.x = -0.08 + Math.sin(dance) * 0.1;
        d.shadow.scale.setScalar(1 - hop * 0.25);
      } else if (isWaddling) {
        const speedRef = Math.max(mommaSpeed, chickSpeed);
        d.waddlePhase += dt * (11.5 + speedRef * 2.2);
        const p = d.waddlePhase;
        const waddle = Math.sin(p);
        const hop = Math.abs(Math.sin(p));
        d.bodyGroup.position.y = hop * 0.022;
        d.bodyGroup.rotation.z = waddle * 0.16;
        d.wingL.rotation.z = 0.18 + Math.max(0, waddle) * 0.28;
        d.wingR.rotation.z = -0.18 - Math.max(0, -waddle) * 0.28;
        d.footL.rotation.x = Math.sin(p) * 0.65;
        d.footR.rotation.x = -Math.sin(p) * 0.65;
        d.headGroup.rotation.x = Math.cos(p * 2) * 0.06;
        d.shadow.scale.setScalar(0.95);
      } else {
        const idle = Math.sin(elapsed * 3.4 + k * 0.9);
        d.bodyGroup.position.y = idle * 0.004;
        d.bodyGroup.rotation.z = THREE.MathUtils.damp(
          d.bodyGroup.rotation.z,
          Math.sin(elapsed * 2.0 + k * 1.3) * 0.04,
          10,
          dt,
        );
        d.wingL.rotation.z = THREE.MathUtils.damp(d.wingL.rotation.z, 0.06, 12, dt);
        d.wingR.rotation.z = THREE.MathUtils.damp(d.wingR.rotation.z, -0.06, 12, dt);
        d.footL.rotation.x = THREE.MathUtils.damp(d.footL.rotation.x, 0, 14, dt);
        d.footR.rotation.x = THREE.MathUtils.damp(d.footR.rotation.x, 0, 14, dt);
        d.headGroup.rotation.x = idle * 0.04;
        d.headGroup.rotation.y = Math.sin(elapsed * 1.4 + k * 1.7) * 0.22;
        d.shadow.scale.setScalar(1);
      }
    }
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
      this.seedDuckTrail();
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
    const heightOffset =
      this.currentPetId === 'pet_banana_monkey'
        ? 0.7
        : this.currentPetId === 'pet_duck_family'
          ? 0.64
          : 0.56;
    out.set(
      this.root.position.x,
      this.root.position.y + heightOffset,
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
    this.seedDuckTrail();
  }

  private pickCozyWanderTarget(
    playerX: number,
    playerY: number,
    playerZ: number,
    getGroundHeight: GroundHeightFn,
    resolveCollision: ResolveCollisionFn,
    peerPos: { x: number; z: number } | null = null,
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
      const distFromPeer = peerPos
        ? Math.hypot(safe.x - peerPos.x, safe.z - peerPos.z)
        : 99;
      if (
        Math.abs(gy - playerY) < 1.2 &&
        distFromPlayer >= 1.32 &&
        stepDist >= 0.75 &&
        distFromPeer >= 1.02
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
        if (distToPlayer > ZONE_LEAVE_RADIUS) {
          this.mode = 'catchup';
          this.frontHoldTimer = 0;
        } else if (this.mode === 'catchup' && distToPlayer <= CATCHUP_RESUME_RADIUS) {
          this.mode = 'wander';
          this.wanderPauseTimer = 0.8 + Math.random() * 1.1;
        }

        if (distToPlayer < MIN_SAFE_GAP) {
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

        if (peerPos) {
          const pdx = pos.x - peerPos.x;
          const pdz = pos.z - peerPos.z;
          const pDist = Math.hypot(pdx, pdz) || 0.001;
          const MIN_PEER_GAP = 0.96;
          if (pDist < MIN_PEER_GAP) {
            const sep = Math.min(0.3, (MIN_PEER_GAP - pDist) * 1.35);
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
          const flankYaw = playerYaw + 1.22;
          const goalX = peerPos
            ? playerX + Math.sin(flankYaw) * 1.62
            : playerX;
          const goalZ = peerPos
            ? playerZ + Math.cos(flankYaw) * 1.62
            : playerZ;
          const gdx = goalX - pos.x;
          const gdz = goalZ - pos.z;
          const gDist = Math.hypot(gdx, gdz) || 0.001;
          isMoving = true;
          const excess = Math.max(0, peerPos ? gDist - 0.35 : distToPlayer - 2.0);
          moveSpeed = THREE.MathUtils.clamp(2.5 + excess * 0.95, 2.5, 4.9);
          const step = Math.min(peerPos ? gDist : excess, moveSpeed * dt);
          const nx = pos.x + (gdx / gDist) * step;
          const nz = pos.z + (gdz / gDist) * step;
          const safe = resolveCollision(nx, nz, this.radius, pos.y);
          pos.x = safe.x;
          pos.z = safe.z;
          this.turnSmoothlyToward(Math.atan2(gdx, gdz), dt, 12);
        } else if (this.joyTimer > 0 || this.frontHoldTimer > 0 || pauseWander) {
          this.turnSmoothlyToward(yawToPlayer, dt, 12);
        } else {
          if (this.wanderPauseTimer > 0) {
            this.wanderPauseTimer -= dt;
            if (this.wanderPauseTimer <= 0) {
              this.pickCozyWanderTarget(
                playerX,
                playerY,
                playerZ,
                getGroundHeight,
                resolveCollision,
                peerPos,
              );
            }
          } else {
            const wdx = this.targetX - pos.x;
            const wdz = this.targetZ - pos.z;
            const wDist = Math.hypot(wdx, wdz);
            if (wDist < 0.18) {
              this.wanderPauseTimer =
                this.currentPetId === 'pet_banana_monkey'
                  ? 2.2 + Math.random() * 2.4
                  : 1.2 + Math.random() * 1.8;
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
    // SPECIES-DISPATCHED ARTICULATED ANIMATION
    // -------------------------------------------------------------------------
    if (this.currentPetId === 'pet_banana_monkey') {
      this.animateBananaMonkey(dt, elapsed, isMoving, moveSpeed);
    } else if (this.currentPetId === 'pet_duck_family') {
      this.animateMommaDuck(dt, elapsed, isMoving, moveSpeed);
      this.updateDucklings(dt, elapsed, playerY, isMoving, moveSpeed, getGroundHeight);
    } else {
      this.animateMouse(dt, elapsed, isMoving, moveSpeed);
    }
  }

  private animateBananaMonkey(
    dt: number,
    elapsed: number,
    isMoving: boolean,
    moveSpeed: number,
  ) {
    let hipY = 0;
    let hipRoll = 0;
    let chestPitch = 0;
    let chestRoll = 0;
    let headPitch = 0;
    let headYaw = 0;
    let headRoll = 0;
    let squashY = 1;
    let squashXZ = 1;
    let shadowScale = 1.08;
    let isHappy = false;

    let armL = 0;
    let armLRoll = 0.14;
    let armR = -0.2;
    let armRRoll = -0.14;
    let pawL = 0;
    let pawR = 0;
    let pawRRoll = 0;
    let thighL = 0;
    let thighR = 0;
    let footL = 0;
    let footR = 0;

    let tailBaseX = 0.35;
    let tailMidX = 0.55;
    let tailTipX = 0.65;
    let tailAmp = 0.24;
    let tailFreq = 2.8;
    let jawBob = 0;

    if (this.joyTimer > 0 && !isMoving) {
      isHappy = true;
      const danceT = elapsed * 10.6;
      const arc = Math.abs(Math.sin(danceT));
      hipY = arc * 0.24;
      chestPitch = -0.14;
      chestRoll = Math.sin(danceT * 0.5) * 0.12;
      headPitch = -0.06 + Math.sin(danceT) * 0.1;
      headRoll = Math.sin(danceT * 0.5) * 0.14;
      squashY = 1 + arc * 0.08;
      squashXZ = 1 - arc * 0.04;

      armL = -2.1 + Math.sin(danceT * 1.4) * 0.35;
      armLRoll = 0.35;
      armR = -2.2 - Math.sin(danceT * 1.4) * 0.35;
      armRRoll = -0.35;
      pawR = -0.3;
      thighL = 0.15 - arc * 0.3;
      thighR = 0.15 - arc * 0.3;
      footL = arc * 0.32;
      footR = arc * 0.32;

      tailFreq = 12.0;
      tailAmp = 0.45;
      tailBaseX = 0.55;
      shadowScale = 1.08 - arc * 0.28;
    } else if (isMoving) {
      // Energetic bouncy monkey lope holding banana upright & safe in right paw
      this.walkPhase += dt * (9.2 + moveSpeed * 2.0);
      const p = this.walkPhase;
      const hop = Math.abs(Math.sin(p));
      hipY = hop * 0.07;
      hipRoll = Math.sin(p) * 0.08;
      chestPitch = 0.16;
      chestRoll = Math.sin(p) * 0.08;
      headPitch = -0.08 + Math.cos(p * 2) * 0.05;
      squashY = 1 + (hop - 0.3) * 0.08;
      squashXZ = 1 - (hop - 0.3) * 0.04;

      armL = Math.sin(p) * 0.72;
      armLRoll = 0.18;
      // Right hand keeps banana lifted forward while running
      armR = -0.58 - Math.sin(p) * 0.35;
      armRRoll = -0.22;
      pawR = -0.38;

      thighL = -Math.sin(p) * 0.68;
      thighR = Math.sin(p) * 0.68;
      footL = Math.max(0, Math.cos(p)) * 0.45;
      footR = Math.max(0, -Math.cos(p)) * 0.45;

      tailFreq = 9.0;
      tailAmp = 0.34;
      tailBaseX = 0.48;
      shadowScale = 1.05 - hop * 0.14;
    } else {
      // IDLE BANANA-EATING ACTION ("có hành động ăn chuối khi đứng yên")
      const cycle = elapsed % 4.6;
      const breath = Math.sin(elapsed * 2.8);
      if (cycle < 3.45) {
        // Cozy munching phase!
        const eatBlend = Math.min(
          1,
          Math.min(cycle / 0.35, (3.45 - cycle) / 0.35),
        );
        const biteWave = Math.sin(elapsed * 10.5);
        const nibble = Math.max(0, biteWave);

        // Occasional happy eye-squint while savoring banana
        if (Math.sin(elapsed * 3.1) > 0.74) {
          isHappy = true;
        }

        hipY = -0.015 * eatBlend + breath * 0.005;
        chestPitch = -0.08 * eatBlend + breath * 0.02;
        headPitch = (0.14 + nibble * 0.09) * eatBlend;
        headRoll = Math.sin(elapsed * 4.4) * 0.09 * eatBlend;
        headYaw = Math.sin(elapsed * 2.2) * 0.08 * eatBlend;

        // Right arm raises peeled banana smoothly to monkey's mouth & nibbles!
        armR = THREE.MathUtils.lerp(-0.22, -1.38 + nibble * 0.16, eatBlend);
        armRRoll = THREE.MathUtils.lerp(-0.14, -0.44, eatBlend);
        pawR = THREE.MathUtils.lerp(-0.15, -0.56 + nibble * 0.18, eatBlend);
        pawRRoll = THREE.MathUtils.lerp(0, 0.36, eatBlend);

        // Left paw rests happily near tummy
        armL = THREE.MathUtils.lerp(0.05, -0.38, eatBlend);
        armLRoll = THREE.MathUtils.lerp(0.14, -0.18, eatBlend);

        jawBob = nibble * eatBlend;
        tailBaseX = 0.38;
        tailFreq = 3.8;
        tailAmp = 0.28;
      } else {
        // Short cheerful look-around pause between bites
        hipY = breath * 0.006;
        chestPitch = breath * 0.025;
        headPitch = breath * 0.03;
        headYaw = this.headYawTarget;
        headRoll = this.headTiltTarget;
        armL = 0.06;
        armLRoll = 0.16;
        armR = -0.25;
        armRRoll = -0.18;
        pawR = -0.2;
      }
      squashY = 1 + breath * 0.02;
      squashXZ = 1 - breath * 0.01;
    }

    this.hipPivot.position.y = THREE.MathUtils.damp(this.hipPivot.position.y, hipY, 18, dt);
    this.hipPivot.rotation.z = THREE.MathUtils.damp(this.hipPivot.rotation.z, hipRoll, 14, dt);
    this.bodySquashGroup.scale.set(
      THREE.MathUtils.damp(this.bodySquashGroup.scale.x, squashXZ, 16, dt),
      THREE.MathUtils.damp(this.bodySquashGroup.scale.y, squashY, 16, dt),
      THREE.MathUtils.damp(this.bodySquashGroup.scale.z, squashXZ, 16, dt),
    );
    this.chestPivot.rotation.x = THREE.MathUtils.damp(this.chestPivot.rotation.x, chestPitch, 14, dt);
    this.chestPivot.rotation.z = THREE.MathUtils.damp(this.chestPivot.rotation.z, chestRoll, 14, dt);

    this.headPivot.rotation.x = THREE.MathUtils.damp(this.headPivot.rotation.x, headPitch, 12, dt);
    this.headPivot.rotation.y = THREE.MathUtils.damp(this.headPivot.rotation.y, headYaw, 8, dt);
    this.headPivot.rotation.z = THREE.MathUtils.damp(this.headPivot.rotation.z, headRoll, 8, dt);

    if (this.monkeyJawGroup) {
      this.monkeyJawGroup.position.y = -0.038 - jawBob * 0.009;
      this.monkeyJawGroup.scale.y = 1 + jawBob * 0.14;
    }

    const lk = 16;
    this.frontLeftArm.rotation.x = THREE.MathUtils.damp(this.frontLeftArm.rotation.x, armL, lk, dt);
    this.frontLeftArm.rotation.z = THREE.MathUtils.damp(this.frontLeftArm.rotation.z, armLRoll, lk, dt);
    this.frontRightArm.rotation.x = THREE.MathUtils.damp(this.frontRightArm.rotation.x, armR, lk, dt);
    this.frontRightArm.rotation.z = THREE.MathUtils.damp(this.frontRightArm.rotation.z, armRRoll, lk, dt);
    this.frontLeftPaw.rotation.x = THREE.MathUtils.damp(this.frontLeftPaw.rotation.x, pawL, lk, dt);
    this.frontRightPaw.rotation.x = THREE.MathUtils.damp(this.frontRightPaw.rotation.x, pawR, lk, dt);
    this.frontRightPaw.rotation.z = THREE.MathUtils.damp(this.frontRightPaw.rotation.z, pawRRoll, lk, dt);

    this.backLeftThigh.rotation.x = THREE.MathUtils.damp(this.backLeftThigh.rotation.x, thighL, lk, dt);
    this.backRightThigh.rotation.x = THREE.MathUtils.damp(this.backRightThigh.rotation.x, thighR, lk, dt);
    this.backLeftFoot.rotation.x = THREE.MathUtils.damp(this.backLeftFoot.rotation.x, footL, lk, dt);
    this.backRightFoot.rotation.x = THREE.MathUtils.damp(this.backRightFoot.rotation.x, footR, lk, dt);

    // Expressive curled monkey tail hook
    const tPhase = elapsed * tailFreq;
    this.tailBasePivot.rotation.y = Math.sin(tPhase) * tailAmp;
    this.tailBasePivot.rotation.x = tailBaseX + Math.cos(tPhase * 0.8) * 0.06;
    this.tailMidPivot.rotation.y = Math.sin(tPhase - 0.8) * tailAmp * 1.05;
    this.tailMidPivot.rotation.x = tailMidX + Math.sin(tPhase - 0.5) * 0.06;
    this.tailTipPivot.rotation.y = Math.sin(tPhase - 1.6) * tailAmp * 1.1;
    this.tailTipPivot.rotation.x = tailTipX + Math.cos(tPhase - 1.1) * 0.08;

    this.shadowMesh.scale.setScalar(shadowScale);
    this.updateEyes(isHappy, dt);
  }

  private animateMommaDuck(
    dt: number,
    elapsed: number,
    isMoving: boolean,
    moveSpeed: number,
  ) {
    let hipY = 0;
    let bodyRoll = 0;
    let chestPitch = 0;
    let headPitch = 0;
    let headYaw = 0;
    let headRoll = 0;
    let squashY = 1;
    let squashXZ = 1;
    let wingFlapL = 0.05;
    let wingFlapR = -0.05;
    let thighL = 0;
    let thighR = 0;
    let tailWag = 0;
    let shadowScale = 1.06;
    let isHappy = false;

    if (this.joyTimer > 0 && !isMoving) {
      isHappy = true;
      const danceT = elapsed * 10.6;
      const arc = Math.abs(Math.sin(danceT));
      hipY = arc * 0.2;
      bodyRoll = Math.sin(danceT * 0.5) * 0.14;
      chestPitch = -0.14;
      headPitch = -0.08 + Math.sin(danceT) * 0.12;
      squashY = 1 + arc * 0.08;
      squashXZ = 1 - arc * 0.04;
      wingFlapL = 0.62 + Math.sin(danceT * 1.4) * 0.45;
      wingFlapR = -0.62 - Math.sin(danceT * 1.4) * 0.45;
      thighL = arc * 0.32;
      thighR = arc * 0.32;
      tailWag = Math.sin(danceT * 2) * 0.38;
      shadowScale = 1.06 - arc * 0.25;
    } else if (isMoving) {
      this.walkPhase += dt * (10.5 + moveSpeed * 2.0);
      const p = this.walkPhase;
      const waddle = Math.sin(p);
      const hop = Math.abs(Math.sin(p));
      hipY = hop * 0.032;
      bodyRoll = waddle * 0.14;
      chestPitch = 0.06;
      headPitch = Math.cos(p * 2) * 0.06;
      squashY = 1 + (hop - 0.3) * 0.06;
      squashXZ = 1 - (hop - 0.3) * 0.03;
      wingFlapL = 0.16 + Math.max(0, waddle) * 0.25;
      wingFlapR = -0.16 - Math.max(0, -waddle) * 0.25;
      thighL = Math.sin(p) * 0.62;
      thighR = -Math.sin(p) * 0.62;
      tailWag = Math.sin(p) * 0.28;
      shadowScale = 1.02 - hop * 0.08;
    } else {
      const breath = Math.sin(elapsed * 3.0);
      hipY = breath * 0.004;
      chestPitch = breath * 0.02;
      headPitch = breath * 0.03;
      headYaw = this.headYawTarget;
      headRoll = this.headTiltTarget * 0.7;
      squashY = 1 + breath * 0.02;
      squashXZ = 1 - breath * 0.01;
      tailWag = Math.sin(elapsed * 4.2) * 0.12;
    }

    this.hipPivot.position.y = THREE.MathUtils.damp(this.hipPivot.position.y, hipY, 18, dt);
    this.hipPivot.rotation.z = THREE.MathUtils.damp(this.hipPivot.rotation.z, bodyRoll, 14, dt);
    this.bodySquashGroup.scale.set(
      THREE.MathUtils.damp(this.bodySquashGroup.scale.x, squashXZ, 16, dt),
      THREE.MathUtils.damp(this.bodySquashGroup.scale.y, squashY, 16, dt),
      THREE.MathUtils.damp(this.bodySquashGroup.scale.z, squashXZ, 16, dt),
    );
    this.chestPivot.rotation.x = THREE.MathUtils.damp(this.chestPivot.rotation.x, chestPitch, 14, dt);
    this.headPivot.rotation.x = THREE.MathUtils.damp(this.headPivot.rotation.x, headPitch, 12, dt);
    this.headPivot.rotation.y = THREE.MathUtils.damp(this.headPivot.rotation.y, headYaw, 7, dt);
    this.headPivot.rotation.z = THREE.MathUtils.damp(this.headPivot.rotation.z, headRoll, 7, dt);

    this.frontLeftArm.rotation.z = THREE.MathUtils.damp(this.frontLeftArm.rotation.z, wingFlapL, 16, dt);
    this.frontRightArm.rotation.z = THREE.MathUtils.damp(this.frontRightArm.rotation.z, wingFlapR, 16, dt);
    this.backLeftThigh.rotation.x = THREE.MathUtils.damp(this.backLeftThigh.rotation.x, thighL, 18, dt);
    this.backRightThigh.rotation.x = THREE.MathUtils.damp(this.backRightThigh.rotation.x, thighR, 18, dt);
    this.tailBasePivot.rotation.y = tailWag;

    this.shadowMesh.scale.setScalar(shadowScale);
    this.updateEyes(isHappy, dt);
  }

  private animateMouse(
    dt: number,
    elapsed: number,
    isMoving: boolean,
    moveSpeed: number,
  ) {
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

    const sniffPulse =
      this.sniffActiveTimer > 0
        ? Math.sin(elapsed * 30.0)
        : Math.sin(elapsed * 4.5) * 0.25;
    this.noseGroup.position.y = -0.015 + sniffPulse * 0.0045;
    this.whiskerPivotL.rotation.z = sniffPulse * 0.14;
    this.whiskerPivotR.rotation.z = -sniffPulse * 0.14;
    this.whiskerPivotL.rotation.y = sniffPulse * 0.08;
    this.whiskerPivotR.rotation.y = -sniffPulse * 0.08;

    this.leftEarPivot.rotation.x = THREE.MathUtils.damp(this.leftEarPivot.rotation.x, -0.08 + earPitchL, 18, dt);
    this.rightEarPivot.rotation.x = THREE.MathUtils.damp(this.rightEarPivot.rotation.x, -0.08 + earPitchR, 18, dt);
    this.leftEarPivot.rotation.z = -0.18 + earRoll;
    this.rightEarPivot.rotation.z = 0.18 - earRoll;

    const lk = 18;
    this.frontLeftArm.rotation.x = THREE.MathUtils.damp(this.frontLeftArm.rotation.x, armL, lk, dt);
    this.frontRightArm.rotation.x = THREE.MathUtils.damp(this.frontRightArm.rotation.x, armR, lk, dt);
    this.frontLeftPaw.rotation.x = THREE.MathUtils.damp(this.frontLeftPaw.rotation.x, pawL, lk, dt);
    this.frontRightPaw.rotation.x = THREE.MathUtils.damp(this.frontRightPaw.rotation.x, pawR, lk, dt);

    this.backLeftThigh.rotation.x = THREE.MathUtils.damp(this.backLeftThigh.rotation.x, thighL, lk, dt);
    this.backRightThigh.rotation.x = THREE.MathUtils.damp(this.backRightThigh.rotation.x, thighR, lk, dt);
    this.backLeftFoot.rotation.x = THREE.MathUtils.damp(this.backLeftFoot.rotation.x, footL, lk, dt);
    this.backRightFoot.rotation.x = THREE.MathUtils.damp(this.backRightFoot.rotation.x, footR, lk, dt);

    const tPhase = elapsed * tailFreq;
    this.tailBasePivot.rotation.y = Math.sin(tPhase) * tailAmp;
    this.tailBasePivot.rotation.x = 0.2 + tailLift + Math.cos(tPhase * 0.8) * 0.05;
    this.tailMidPivot.rotation.y = Math.sin(tPhase - 0.9) * tailAmp * 1.12;
    this.tailMidPivot.rotation.x = 0.26 + Math.sin(tPhase - 0.5) * 0.07;
    this.tailTipPivot.rotation.y = Math.sin(tPhase - 1.8) * tailAmp * 1.22;
    this.tailTipPivot.rotation.x = -0.14 + Math.cos(tPhase - 1.2) * 0.08;

    this.shadowMesh.scale.setScalar(shadowScale);
    this.updateEyes(isHappy, dt);
  }

  private updateEyes(isHappy: boolean, dt: number) {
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
