import * as THREE from 'three';
import {
  ActionType,
  CharacterSpecies,
  OutfitConfig,
} from '../types/character';
import { createToonMaterial, getBlobShadowTexture } from '../engine/materials';
import { ToolId } from '../types/townSystem';
import { buildFossilHold3DMesh, buildTool3DMesh } from '../utils/item3dPreview';
import {
  buildBugNetMesh,
  buildDetailedFishingRodMesh,
  buildFish3DMesh,
  buildTongsMesh,
  FishingRodRigResult,
  TongsRigResult,
} from '../features/fishing/fishingAssets';
import { CatchCarryMode } from '../features/fishing/fishingCatalog';
import { buildBugStaticMesh } from '../features/bugs/bugAssets';
import { buildSeaStaticMesh } from '../features/sea/seaAssets';
import {
  buildMushroom3DMesh,
  buildMushroomSoup3DMesh,
} from '../features/mushrooms/mushroomAssets';
import { buildDish3DMesh, buildCropHold3DMesh, buildWateringCanMesh } from '../features/farming/farmingAssets';
import type { CropMutationVariant } from '../features/farming/farmingCatalog';
import {
  animateCreatureModel,
  buildCreatureStageMesh,
  CreatureModelHandle,
} from '../features/creatures/creatureModels';

function disposeGroupChildren(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
  }
}

interface Eye3DAssembly {
  group: THREE.Group;
  openParts: THREE.Group;
  happyArc: THREE.Mesh;
}

export class CritterCharacterRig {
  public readonly root = new THREE.Group();
  public readonly characterGroup = new THREE.Group();

  // Articulated skeleton hierarchy (Character faces +Z: -X is Character's Right, +X is Character's Left)
  private readonly pelvisGroup = new THREE.Group();
  private readonly torsoGroup = new THREE.Group();
  private readonly headPivot = new THREE.Group();
  private readonly earLeftPivot = new THREE.Group(); // +X side (Character's Left)
  private readonly earRightPivot = new THREE.Group(); // -X side (Character's Right)
  private readonly armCharRightPivot = new THREE.Group(); // -X side (holds items!)
  private readonly armCharLeftPivot = new THREE.Group(); // +X side (waves!)
  private readonly legCharRightPivot = new THREE.Group(); // -X side
  private readonly legCharLeftPivot = new THREE.Group(); // +X side
  private readonly tailPivot = new THREE.Group();

  // Modular clothing & accessory anchors
  private readonly torsoOutfitGroup = new THREE.Group();
  private readonly pelvisOutfitGroup = new THREE.Group();
  private readonly armRightOutfitGroup = new THREE.Group();
  private readonly armLeftOutfitGroup = new THREE.Group();
  private readonly legRightOutfitGroup = new THREE.Group();
  private readonly legLeftOutfitGroup = new THREE.Group();
  private readonly hatAnchor = new THREE.Group();
  private readonly diveGearGroup = new THREE.Group();
  private readonly handAnchorRight = new THREE.Group();
  private readonly twoHandAnchor = new THREE.Group();
  private readonly backAnchor = new THREE.Group();
  private readonly caughtFishAnchor = new THREE.Group();
  private readonly mountRightGroup = new THREE.Group();
  private readonly mountLeftGroup = new THREE.Group();
  private readonly dragonMountGroup = new THREE.Group();
  private dragonMountHandle: CreatureModelHandle | null = null;
  private readonly skateWheels: THREE.Object3D[] = [];
  private mountVisibleCurrent = false;
  private skateWheelSpinAngle = 0;

  // Dynamic umbrella upright pivot so umbrella never tilts into face
  private umbrellaStemGroup: THREE.Group | null = null;
  private activeToolGroup: THREE.Group | null = null;
  private rodRig: FishingRodRigResult | null = null;
  private tongsRig: TongsRigResult | null = null;
  private equippedToolId: ToolId | null = null;
  private holdingWorldWateringCan = false;
  private swingKind: 'chop' | 'chop-mushroom' | 'mine' | 'net-catch' | 'tongs-catch' | 'hoe' | 'water' | null = null;
  private swingElapsed = 0;
  private swingDuration = 0.62;
  private fishingPose: 'none' | 'cast' | 'wait' | 'pull' | 'caught' = 'none';
  private fishingPoseElapsed = 0;
  private rodBendTarget = 0;
  private rodBendCurrent = 0;
  private caughtKind: 'fish' | 'bug' | 'sea' | 'dish' | 'crop' | 'mushroom' | 'fossil' | null = null;
  private caughtFishId: string | null = null;
  private caughtCarryMode: CatchCarryMode = 'hand';
  private caughtMutation: CropMutationVariant = 'normal';
  private caughtIsShowcase = false;
  private readonly _rodTipWorldPos = new THREE.Vector3();
  private readonly _rootWorldQuat = new THREE.Quaternion();
  private readonly _tipWorldQuat = new THREE.Quaternion();

  // 3D facial expression parts
  private leftEye: Eye3DAssembly | null = null;
  private rightEye: Eye3DAssembly | null = null;
  private mouthClosedGroup: THREE.Group | null = null;
  private mouthHappyGroup: THREE.Group | null = null;
  private shadowMesh: THREE.Mesh;
  private bodyGroup = new THREE.Group();

  // Animation state
  private species: CharacterSpecies;
  private outfit: OutfitConfig;
  private currentAction: ActionType = 'idle';
  private blinkTimer = 2.6;
  private isBlinking = false;
  private earBounce = 0;
  private earBounceVel = 0;
  private jumpPhase = 0;
  private earBaseRightX = 0;
  private earBaseRightZ = -0.1;
  private earBaseLeftX = 0;
  private earBaseLeftZ = 0.1;
  private earHatCleared = false;
  private ridingSpringHorse = false;
  private hideSeatShadow = false;

  constructor(species: CharacterSpecies, outfit: OutfitConfig) {
    this.species = species;
    this.outfit = { ...outfit };

    const shadowGeo = new THREE.PlaneGeometry(1.06, 1.06);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: getBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.y = 0.015;
    this.root.add(this.shadowMesh);

    this.root.add(this.characterGroup);
    this.buildSkeletonHierarchy();
    this.rebuildCharacter(species, outfit);
  }

  private buildSkeletonHierarchy() {
    this.pelvisGroup.position.set(0, 0.36, 0);
    this.characterGroup.add(this.pelvisGroup);

    this.legCharRightPivot.position.set(-0.135, 0.02, 0);
    this.legCharLeftPivot.position.set(0.135, 0.02, 0);
    this.pelvisGroup.add(this.legCharRightPivot, this.legCharLeftPivot);

    this.tailPivot.position.set(0, 0.07, -0.21);
    this.pelvisGroup.add(this.tailPivot);

    this.torsoGroup.position.set(0, 0.03, 0);
    this.pelvisGroup.add(this.torsoGroup);

    // Character's Right Arm (-X) holds tools/umbrellas; Character's Left Arm (+X) waves
    this.armCharRightPivot.position.set(-0.265, 0.38, 0);
    this.armCharLeftPivot.position.set(0.265, 0.38, 0);
    this.torsoGroup.add(this.armCharRightPivot, this.armCharLeftPivot);

    this.handAnchorRight.position.set(-0.015, -0.265, 0.035);
    this.armCharRightPivot.add(this.handAnchorRight);

    this.twoHandAnchor.position.set(0, 0.24, 0.30);
    this.torsoGroup.add(this.twoHandAnchor);

    this.backAnchor.position.set(0, 0.24, -0.23);
    this.torsoGroup.add(this.backAnchor);

    this.headPivot.position.set(0, 0.48, 0);
    this.torsoGroup.add(this.headPivot);

    this.caughtFishAnchor.position.set(0, 0.31, 0.44);
    this.caughtFishAnchor.visible = false;
    this.torsoGroup.add(this.caughtFishAnchor);

    this.pelvisGroup.add(this.pelvisOutfitGroup);
    this.torsoGroup.add(this.torsoOutfitGroup);
    this.armCharRightPivot.add(this.armRightOutfitGroup);
    this.armCharLeftPivot.add(this.armLeftOutfitGroup);
    this.legCharRightPivot.add(this.legRightOutfitGroup);
    this.legCharLeftPivot.add(this.legLeftOutfitGroup);
    this.legCharRightPivot.add(this.mountRightGroup);
    this.legCharLeftPivot.add(this.mountLeftGroup);
    this.root.add(this.dragonMountGroup);
    this.diveGearGroup.visible = false;
    this.headPivot.add(this.hatAnchor, this.diveGearGroup);
  }

  private buildFlushCuteEye(
    isLeftSideOfScreen: boolean,
    species: CharacterSpecies,
    eyeScale = 1,
  ): Eye3DAssembly {
    const group = new THREE.Group();
    group.scale.setScalar(eyeScale);
    const openParts = new THREE.Group();
    group.add(openParts);

    const scleraMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    const pupilMat = new THREE.MeshBasicMaterial({ color: '#241814' });
    const lashMat = new THREE.MeshBasicMaterial({ color: '#2E1F19' });

    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 22, 16),
      scleraMat,
    );
    sclera.scale.set(0.88, 1.06, 0.14);
    openParts.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 20, 14),
      pupilMat,
    );
    pupil.scale.set(0.86, 1.05, 0.14);
    pupil.position.set(
      isLeftSideOfScreen ? 0.011 : -0.011,
      -0.002,
      0.006,
    );
    openParts.add(pupil);

    const sparkle = new THREE.Mesh(
      new THREE.SphereGeometry(0.021, 10, 8),
      scleraMat,
    );
    sparkle.scale.set(1, 1, 0.25);
    sparkle.position.set(
      (isLeftSideOfScreen ? 0.011 : -0.011) - 0.017,
      0.024,
      0.015,
    );
    openParts.add(sparkle);

    if (species === 'rabbit') {
      const dir = isLeftSideOfScreen ? -1 : 1;
      const lash = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.007, 0.032, 4, 8),
        lashMat,
      );
      lash.position.set(dir * 0.062, 0.056, 0.006);
      lash.rotation.z = dir * -0.82;
      openParts.add(lash);
    }

    const happyArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.013, 8, 16, Math.PI),
      lashMat,
    );
    happyArc.scale.set(1, 0.9, 0.45);
    happyArc.visible = false;
    group.add(happyArc);

    return { group, openParts, happyArc };
  }

  public rebuildCharacter(species: CharacterSpecies, outfit: OutfitConfig) {
    this.species = species;
    this.outfit = { ...outfit };

    disposeGroupChildren(this.bodyGroup);
    this.bodyGroup.removeFromParent();
    disposeGroupChildren(this.earLeftPivot);
    disposeGroupChildren(this.earRightPivot);
    disposeGroupChildren(this.tailPivot);
    disposeGroupChildren(this.diveGearGroup);

    this.clearAnatomyFromPivot(this.legCharRightPivot, this.legRightOutfitGroup);
    this.clearAnatomyFromPivot(this.legCharLeftPivot, this.legLeftOutfitGroup);
    this.clearAnatomyFromPivot(this.armCharRightPivot, this.armRightOutfitGroup);
    this.clearAnatomyFromPivot(this.armCharLeftPivot, this.armLeftOutfitGroup);
    this.clearAnatomyFromPivot(this.headPivot, this.hatAnchor);

    const furMat = createToonMaterial(outfit.furColor);
    const secMat = createToonMaterial(outfit.secondaryFurColor);
    const darkInkMat = createToonMaterial('#2A1B14');
    const blushMat = createToonMaterial(
      species === 'rabbit' ? '#F8A9BC' : '#EEA08A',
    );

    // 1. Torso Core & Clean Neck Bridge
    const torsoPts = [
      new THREE.Vector2(0.001, -0.02),
      new THREE.Vector2(0.2, -0.01),
      new THREE.Vector2(0.24, 0.1),
      new THREE.Vector2(0.225, 0.28),
      new THREE.Vector2(0.18, 0.4),
      new THREE.Vector2(0.122, 0.46),
      new THREE.Vector2(0.001, 0.48),
    ];
    const torsoMesh = new THREE.Mesh(
      new THREE.LatheGeometry(torsoPts, 24),
      furMat,
    );
    torsoMesh.scale.set(1.02, 1, 0.94);
    this.bodyGroup.add(torsoMesh);

    const neckBridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.128, 0.11, 18),
      furMat,
    );
    neckBridge.position.set(0, 0.47, 0);
    this.bodyGroup.add(neckBridge);

    this.torsoGroup.add(this.bodyGroup);

    // 2. Legs (Footwear built dynamically in applyOutfit)
    const buildLeg = (pivot: THREE.Group) => {
      const legMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.072, 0.13, 8, 14),
        furMat,
      );
      legMesh.position.set(0, -0.145, 0);
      pivot.add(legMesh);
    };
    buildLeg(this.legCharRightPivot);
    buildLeg(this.legCharLeftPivot);

    // 3. Arms & Mitten Paws
    const buildArmAndPaw = (pivot: THREE.Group, isNegativeX: boolean) => {
      const armMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.058, 0.18, 8, 14),
        furMat,
      );
      armMesh.position.set(0, -0.135, 0);
      pivot.add(armMesh);

      const paw = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 16, 12),
        secMat,
      );
      paw.scale.set(0.95, 1.05, 0.92);
      paw.position.set(0, -0.255, 0.008);
      pivot.add(paw);

      const thumb = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 10, 8),
        secMat,
      );
      thumb.position.set(isNegativeX ? 0.042 : -0.042, -0.23, 0.04);
      pivot.add(thumb);
    };
    buildArmAndPaw(this.armCharRightPivot, true);
    buildArmAndPaw(this.armCharLeftPivot, false);

    // 4. Tail — Natural Cute Tapered Puppy Tail (angled softly backward-upward, NO fishhook!)
    if (species === 'dog') {
      const tailPts = [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.042, 0.02),
        new THREE.Vector2(0.054, 0.09),
        new THREE.Vector2(0.052, 0.17),
        new THREE.Vector2(0.036, 0.23),
        new THREE.Vector2(0.001, 0.25),
      ];
      const dogTailGeo = new THREE.LatheGeometry(tailPts, 16);
      const dogTailMesh = new THREE.Mesh(dogTailGeo, furMat);
      // Tilt backward & slightly upward (~52 deg from vertical = natural cheerful puppy tail!)
      dogTailMesh.rotation.x = -0.92;
      this.tailPivot.add(dogTailMesh);

      const tailTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 12, 10),
        secMat,
      );
      tailTip.position.set(0, 0.135, -0.175);
      this.tailPivot.add(tailTip);
    } else {
      // Longer, silky sculpted plush bunny tail with soft secondary fur plume tip
      const bunnyTailPts = [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.048, 0.015),
        new THREE.Vector2(0.078, 0.065),
        new THREE.Vector2(0.072, 0.125),
        new THREE.Vector2(0.044, 0.172),
        new THREE.Vector2(0.001, 0.195),
      ];
      const bunnyTailGeo = new THREE.LatheGeometry(bunnyTailPts, 18);
      const bunnyTailMesh = new THREE.Mesh(bunnyTailGeo, furMat);
      bunnyTailMesh.scale.set(1.06, 1.0, 0.96);
      bunnyTailMesh.rotation.x = -0.76;
      this.tailPivot.add(bunnyTailMesh);

      const tailPlumeTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 16, 12),
        secMat,
      );
      tailPlumeTip.scale.set(0.95, 1.12, 0.95);
      tailPlumeTip.position.set(0, 0.112, -0.108);
      tailPlumeTip.rotation.x = -0.76;
      this.tailPivot.add(tailPlumeTip);
    }

    // 5. Head (Slightly smaller, cuter Puppy head + Petite Bunny head)
    const headRadius = species === 'rabbit' ? 0.385 : 0.405;
    const headCenterY = species === 'rabbit' ? 0.365 : 0.385;
    const headScale =
      species === 'rabbit'
        ? new THREE.Vector3(1.04, 0.94, 0.96)
        : new THREE.Vector3(1.06, 0.94, 0.97);

    const headMesh = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius, 36, 28),
      furMat,
    );
    headMesh.position.set(0, headCenterY, 0);
    headMesh.scale.copy(headScale);
    this.headPivot.add(headMesh);

    // 6. Flush Cute 3D Eyes
    const eyeScale = species === 'rabbit' ? 0.9 : 0.94;
    this.leftEye = this.buildFlushCuteEye(true, species, eyeScale);
    this.rightEye = this.buildFlushCuteEye(false, species, eyeScale);

    const eyeX = species === 'rabbit' ? 0.14 : 0.15;
    const eyeY = species === 'rabbit' ? 0.395 : 0.425;
    const eyeZ = species === 'rabbit' ? 0.342 : 0.365;

    this.leftEye.group.position.set(-eyeX, eyeY, eyeZ);
    this.leftEye.group.rotation.set(-0.08, -0.34, 0);
    this.rightEye.group.position.set(eyeX, eyeY, eyeZ);
    this.rightEye.group.rotation.set(-0.08, 0.34, 0);

    this.headPivot.add(this.leftEye.group, this.rightEye.group);

    // 6b. Cozy Diving Goggles & Snorkel Gear (toggled on automatically underwater)
    const goggleFrameMat = createToonMaterial('#38BDF8');
    const goggleStrapMat = createToonMaterial('#0284C7');
    const goggleLensMat = new THREE.MeshStandardMaterial({
      color: '#CFFAFE',
      roughness: 0.14,
      metalness: 0.08,
      transparent: true,
      opacity: 0.56,
    });
    const snorkelTubeMat = createToonMaterial('#FB7185');
    const snorkelTipMat = createToonMaterial('#FACC15');

    const goggleLensY = eyeY + 0.008;
    const goggleLensZ = eyeZ + 0.044;
    const lensRingGeo = new THREE.TorusGeometry(0.082, 0.015, 10, 22);
    const lensDiscGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.014, 18);
    lensDiscGeo.rotateX(Math.PI / 2);

    const goggleL = new THREE.Group();
    goggleL.position.set(-eyeX, goggleLensY, goggleLensZ);
    goggleL.rotation.set(-0.08, -0.32, 0);
    goggleL.add(new THREE.Mesh(lensRingGeo, goggleFrameMat));
    goggleL.add(new THREE.Mesh(lensDiscGeo, goggleLensMat));

    const goggleR = new THREE.Group();
    goggleR.position.set(eyeX, goggleLensY, goggleLensZ);
    goggleR.rotation.set(-0.08, 0.32, 0);
    goggleR.add(new THREE.Mesh(lensRingGeo, goggleFrameMat));
    goggleR.add(new THREE.Mesh(lensDiscGeo, goggleLensMat));

    const noseBridge = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, 0.072, 4, 8),
      goggleFrameMat,
    );
    noseBridge.rotation.z = Math.PI / 2;
    noseBridge.position.set(0, goggleLensY + 0.008, goggleLensZ + 0.016);

    const strapRadiusX = species === 'rabbit' ? 0.388 : 0.415;
    const goggleStrap = new THREE.Mesh(
      new THREE.TorusGeometry(strapRadiusX, 0.016, 8, 30),
      goggleStrapMat,
    );
    goggleStrap.rotation.x = Math.PI / 2;
    goggleStrap.position.set(0, goggleLensY + 0.01, -0.01);
    goggleStrap.scale.set(1.0, 0.96, 1.0);

    const snorkelGroup = new THREE.Group();
    const snorkelPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.022, 0.42, 12),
      snorkelTubeMat,
    );
    snorkelPipe.position.set(-strapRadiusX - 0.022, goggleLensY + 0.14, 0.04);
    snorkelPipe.rotation.z = 0.08;
    const snorkelMouth = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.016, 0.12, 4, 10),
      goggleStrapMat,
    );
    snorkelMouth.rotation.z = Math.PI / 2.2;
    snorkelMouth.position.set(-strapRadiusX + 0.04, goggleLensY - 0.06, 0.09);
    const snorkelTopCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.022, 0.055, 12),
      snorkelTipMat,
    );
    snorkelTopCap.position.set(-strapRadiusX - 0.038, goggleLensY + 0.36, 0.04);
    snorkelGroup.add(snorkelPipe, snorkelMouth, snorkelTopCap);

    this.diveGearGroup.add(goggleL, goggleR, noseBridge, goggleStrap, snorkelGroup);

    // 7. Rosy Cheek Blushes
    const blushL = new THREE.Mesh(
      new THREE.SphereGeometry(species === 'rabbit' ? 0.05 : 0.054, 14, 10),
      blushMat,
    );
    blushL.scale.set(1.25, 0.68, 0.12);
    blushL.position.set(
      species === 'rabbit' ? -0.22 : -0.238,
      species === 'rabbit' ? 0.275 : 0.285,
      species === 'rabbit' ? 0.292 : 0.318,
    );
    blushL.rotation.set(0.14, -0.58, 0);

    const blushR = blushL.clone();
    blushR.position.x = -blushL.position.x;
    blushR.rotation.y = 0.58;
    this.headPivot.add(blushL, blushR);

    // 8. Muzzle, Nose, Mouth & Ears per species
    this.mouthClosedGroup = new THREE.Group();
    this.mouthHappyGroup = new THREE.Group();
    this.mouthHappyGroup.visible = false;
    this.headPivot.add(this.mouthClosedGroup, this.mouthHappyGroup);

    const happyInnerMat = createToonMaterial('#E26B7A');

    if (species === 'dog') {
      const muzzleMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.132, 24, 18),
        secMat,
      );
      muzzleMesh.scale.set(1.22, 0.74, 0.84);
      muzzleMesh.position.set(0, 0.282, 0.37);
      this.headPivot.add(muzzleMesh);

      const noseMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 18, 14),
        darkInkMat,
      );
      noseMesh.scale.set(1.25, 0.78, 0.82);
      noseMesh.position.set(0, 0.334, 0.476);
      this.headPivot.add(noseMesh);

      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.036, 0.0075, 8, 18, Math.PI * 0.85),
        darkInkMat,
      );
      smile.rotation.z = Math.PI + Math.PI * 0.075;
      smile.rotation.x = 0.28;
      smile.position.set(0, 0.266, 0.464);
      this.mouthClosedGroup.add(smile);

      const happySmile = new THREE.Mesh(
        new THREE.CircleGeometry(0.034, 16, Math.PI, Math.PI),
        happyInnerMat,
      );
      happySmile.position.set(0, 0.258, 0.47);
      happySmile.rotation.x = 0.26;
      const happyRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.035, 0.0065, 8, 16, Math.PI),
        darkInkMat,
      );
      happyRim.rotation.z = Math.PI;
      happyRim.rotation.x = 0.26;
      happyRim.position.set(0, 0.258, 0.47);
      this.mouthHappyGroup.add(happySmile, happyRim);

      // Plush double-layered floppy puppy ears seated cleanly at temple below hats
      this.headPivot.add(this.earRightPivot, this.earLeftPivot);

      const dogEarPts = [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.052, 0.024),
        new THREE.Vector2(0.088, 0.095),
        new THREE.Vector2(0.114, 0.19),
        new THREE.Vector2(0.106, 0.29),
        new THREE.Vector2(0.072, 0.345),
        new THREE.Vector2(0.001, 0.365),
      ];
      const dogEarGeo = new THREE.LatheGeometry(dogEarPts, 22);
      dogEarGeo.rotateX(Math.PI);

      const innerEarPts = [
        new THREE.Vector2(0.001, 0.05),
        new THREE.Vector2(0.048, 0.11),
        new THREE.Vector2(0.068, 0.21),
        new THREE.Vector2(0.054, 0.295),
        new THREE.Vector2(0.001, 0.325),
      ];
      const innerEarGeo = new THREE.LatheGeometry(innerEarPts, 16);
      innerEarGeo.rotateX(Math.PI);

      const earMat = createToonMaterial(
        new THREE.Color(outfit.furColor).multiplyScalar(0.84).getStyle(),
      );
      const innerEarMat = createToonMaterial(
        new THREE.Color(outfit.furColor)
          .lerp(new THREE.Color(outfit.secondaryFurColor), 0.52)
          .getStyle(),
      );
      const buildDogEar = (pivot: THREE.Group, isNegX: boolean) => {
        const earWrap = new THREE.Group();
        earWrap.rotation.z = isNegX ? -0.14 : 0.14;
        earWrap.rotation.y = isNegX ? 0.12 : -0.12;

        // Smooth fur hinge tuft so ear never detaches during movement
        const hingeBall = new THREE.Mesh(
          new THREE.SphereGeometry(0.056, 14, 12),
          earMat,
        );
        hingeBall.scale.set(0.85, 0.9, 1.0);
        earWrap.add(hingeBall);

        const outerEar = new THREE.Mesh(dogEarGeo.clone(), earMat);
        outerEar.scale.set(0.56, 1.0, 1.12);
        outerEar.position.set(isNegX ? -0.015 : 0.015, -0.01, 0.0);
        earWrap.add(outerEar);

        const innerPad = new THREE.Mesh(innerEarGeo.clone(), innerEarMat);
        innerPad.scale.set(0.32, 0.92, 0.78);
        innerPad.position.set(isNegX ? -0.004 : 0.004, -0.012, 0.018);
        earWrap.add(innerPad);

        pivot.add(earWrap);
      };
      buildDogEar(this.earRightPivot, true);
      buildDogEar(this.earLeftPivot, false);
    } else {
      const nosePad = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 16, 12),
        createToonMaterial('#F296AA'),
      );
      nosePad.scale.set(1.25, 0.82, 0.65);
      nosePad.position.set(0, 0.312, 0.378);
      this.headPivot.add(nosePad);

      const arcL = new THREE.Mesh(
        new THREE.TorusGeometry(0.022, 0.007, 8, 16, Math.PI * 0.9),
        darkInkMat,
      );
      arcL.rotation.z = Math.PI * 1.05;
      arcL.rotation.x = 0.18;
      arcL.position.set(-0.021, 0.266, 0.372);

      const arcR = arcL.clone();
      arcR.position.x = 0.021;
      this.mouthClosedGroup.add(arcL, arcR);

      const happyD = new THREE.Mesh(
        new THREE.CircleGeometry(0.031, 16, Math.PI, Math.PI),
        happyInnerMat,
      );
      happyD.position.set(0, 0.266, 0.374);
      happyD.rotation.x = 0.18;
      const happyDRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.032, 0.0065, 8, 16, Math.PI),
        darkInkMat,
      );
      happyDRim.rotation.z = Math.PI;
      happyDRim.rotation.x = 0.18;
      happyDRim.position.set(0, 0.266, 0.374);
      this.mouthHappyGroup.add(happyD, happyDRim);

      this.headPivot.add(this.earRightPivot, this.earLeftPivot);

      const bunnyEarPts = [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.056, 0.035),
        new THREE.Vector2(0.094, 0.16),
        new THREE.Vector2(0.098, 0.31),
        new THREE.Vector2(0.072, 0.43),
        new THREE.Vector2(0.032, 0.485),
        new THREE.Vector2(0.001, 0.505),
      ];
      const bunnyEarGeo = new THREE.LatheGeometry(bunnyEarPts, 22);

      const buildBunnyEar = (pivot: THREE.Group) => {
        const earGroup = new THREE.Group();

        const baseTuft = new THREE.Mesh(
          new THREE.SphereGeometry(0.054, 14, 10),
          furMat,
        );
        baseTuft.scale.set(0.95, 0.78, 0.75);
        earGroup.add(baseTuft);

        const outer = new THREE.Mesh(bunnyEarGeo.clone(), furMat);
        outer.scale.set(0.94, 1.0, 0.46);
        earGroup.add(outer);

        const inner = new THREE.Mesh(
          new THREE.SphereGeometry(0.064, 18, 14),
          secMat,
        );
        inner.scale.set(0.66, 2.25, 0.18);
        inner.position.set(0, 0.24, 0.028);
        earGroup.add(inner);

        pivot.add(earGroup);
      };
      buildBunnyEar(this.earRightPivot);
      buildBunnyEar(this.earLeftPivot);
    }

    this.applyOutfit(outfit);
  }

  private clearAnatomyFromPivot(pivot: THREE.Group, keepGroup: THREE.Group) {
    const toRemove: THREE.Object3D[] = [];
    for (const child of pivot.children) {
      if (
        child !== keepGroup &&
        child !== this.diveGearGroup &&
        child !== this.handAnchorRight &&
        child !== this.mountRightGroup &&
        child !== this.mountLeftGroup
      ) {
        toRemove.push(child);
      }
    }
    for (const obj of toRemove) {
      pivot.remove(obj);
      obj.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          const mesh = node as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
    }
  }

  public applyOutfit(outfit: OutfitConfig) {
    const furChanged =
      outfit.furColor !== this.outfit.furColor ||
      outfit.secondaryFurColor !== this.outfit.secondaryFurColor;

    this.outfit = { ...outfit };

    if (furChanged) {
      this.rebuildCharacter(this.species, this.outfit);
      return;
    }

    disposeGroupChildren(this.torsoOutfitGroup);
    disposeGroupChildren(this.pelvisOutfitGroup);
    disposeGroupChildren(this.armRightOutfitGroup);
    disposeGroupChildren(this.armLeftOutfitGroup);
    disposeGroupChildren(this.legRightOutfitGroup);
    disposeGroupChildren(this.legLeftOutfitGroup);
    disposeGroupChildren(this.hatAnchor);
    disposeGroupChildren(this.handAnchorRight);
    disposeGroupChildren(this.twoHandAnchor);
    disposeGroupChildren(this.backAnchor);
    disposeGroupChildren(this.mountRightGroup);
    disposeGroupChildren(this.mountLeftGroup);
    disposeGroupChildren(this.dragonMountGroup);
    this.dragonMountHandle = null;
    this.skateWheels.length = 0;
    this.umbrellaStemGroup = null;
    this.activeToolGroup = null;
    this.rodRig = null;
    this.tongsRig = null;

    const topMat = createToonMaterial(outfit.topColor);
    const shirtUnderMat = createToonMaterial('#FAF5EB');
    const bottomMat = createToonMaterial(outfit.bottomColor);
    const trimMat = createToonMaterial('#E8C374');

    const buildSmoothSleeve = (
      pivotOutfit: THREE.Group,
      mat: THREE.Material,
      isShort: boolean,
    ) => {
      const shoulderBall = new THREE.Mesh(
        new THREE.SphereGeometry(0.078, 16, 12),
        mat,
      );
      pivotOutfit.add(shoulderBall);

      const len = isShort ? 0.11 : 0.185;
      const sleeveCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.076, 0.07, len, 16),
        mat,
      );
      sleeveCyl.position.y = -len / 2;
      pivotOutfit.add(sleeveCyl);

      if (!isShort) {
        const cuff = new THREE.Mesh(
          new THREE.TorusGeometry(0.07, 0.013, 8, 16),
          shirtUnderMat,
        );
        cuff.rotation.x = Math.PI / 2;
        cuff.position.y = -len;
        pivotOutfit.add(cuff);
      }
    };

    const activeSet = outfit.set ?? 'none';
    const activeShoes = outfit.shoes ?? 'none';

    // --- 1. SETS (Áo liền quần) OR MODULAR TOPS + BOTTOMS ---
    if (activeSet === 'office-female' || activeSet === 'office-male') {
      const crispWhiteMat = createToonMaterial('#FFFFFF');
      const collarShadowMat = createToonMaterial('#E2E8F0');
      const cuffMat = createToonMaterial('#F1F5F9');

      // Tucked crisp white shirt (tapers inward at y=0.068..0.112 so pants/skirt waist sits cleanly outside with zero z-fighting)
      const officeShirtPts: Array<[number, number]> = [
        [0.001, 0.068],
        [0.244, 0.072],
        [0.258, 0.12],
        [0.264, 0.235],
        [0.214, 0.398],
        [0.144, 0.442],
        [0.001, 0.448],
      ];
      const getOfficeShirtR = (y: number): number => {
        if (y <= officeShirtPts[1][1]) return officeShirtPts[1][0];
        for (let i = 1; i < officeShirtPts.length - 1; i++) {
          const [r0, y0] = officeShirtPts[i];
          const [r1, y1] = officeShirtPts[i + 1];
          if (y <= y1) {
            const t = (y - y0) / Math.max(0.0001, y1 - y0);
            return r0 + (r1 - r0) * t;
          }
        }
        return officeShirtPts[5][0];
      };
      const officeFrontZ = (x: number, y: number): number => {
        const r = getOfficeShirtR(y);
        const rx = r * 1.03;
        const rz = r * 0.95;
        const nx = Math.min(0.95, Math.abs(x) / Math.max(0.05, rx));
        return Math.sqrt(Math.max(0, 1 - nx * nx)) * rz;
      };

      // Builds a closed 3D ribbon prism bent seamlessly onto the curved front torso surface
      const buildChestContouredPrism = (
        slices: Array<{ y: number; leftX: number; rightX: number; zOff: number; thickness: number }>,
        cols = 4,
      ): THREE.BufferGeometry => {
        const rowStride = cols + 1;
        const rows = slices.length;
        const positions: number[] = [];
        const indices: number[] = [];

        // Front vertices: [0 .. rows*rowStride - 1]
        for (let r = 0; r < rows; r++) {
          const s = slices[r];
          for (let c = 0; c <= cols; c++) {
            const u = c / cols;
            const x = s.leftX + (s.rightX - s.leftX) * u;
            const z = officeFrontZ(x, s.y) + s.zOff + s.thickness;
            positions.push(x, s.y, z);
          }
        }
        const backOffset = rows * rowStride;
        // Back vertices: [backOffset .. 2*rows*rowStride - 1]
        for (let r = 0; r < rows; r++) {
          const s = slices[r];
          for (let c = 0; c <= cols; c++) {
            const u = c / cols;
            const x = s.leftX + (s.rightX - s.leftX) * u;
            const z = officeFrontZ(x, s.y) + s.zOff;
            positions.push(x, s.y, z);
          }
        }

        for (let r = 0; r < rows - 1; r++) {
          for (let c = 0; c < cols; c++) {
            const f00 = r * rowStride + c;
            const f10 = f00 + 1;
            const f01 = (r + 1) * rowStride + c;
            const f11 = f01 + 1;
            // Front (+Z)
            indices.push(f00, f01, f10, f10, f01, f11);

            const b00 = backOffset + f00;
            const b10 = backOffset + f10;
            const b01 = backOffset + f01;
            const b11 = backOffset + f11;
            // Back (-Z)
            indices.push(b00, b10, b01, b10, b11, b01);
          }
        }
        // Left & Right side walls
        for (let r = 0; r < rows - 1; r++) {
          const fl0 = r * rowStride;
          const fl1 = (r + 1) * rowStride;
          const bl0 = backOffset + fl0;
          const bl1 = backOffset + fl1;
          indices.push(fl0, bl0, fl1, fl1, bl0, bl1);

          const fr0 = r * rowStride + cols;
          const fr1 = (r + 1) * rowStride + cols;
          const br0 = backOffset + fr0;
          const br1 = backOffset + fr1;
          indices.push(fr0, fr1, br0, fr1, br1, br0);
        }
        // Top & Bottom caps
        for (let c = 0; c < cols; c++) {
          const ft0 = c;
          const ft1 = c + 1;
          const bt0 = backOffset + ft0;
          const bt1 = backOffset + ft1;
          indices.push(ft0, ft1, bt0, ft1, bt1, bt0);

          const fb0 = (rows - 1) * rowStride + c;
          const fb1 = fb0 + 1;
          const bb0 = backOffset + fb0;
          const bb1 = backOffset + fb1;
          indices.push(fb0, bb0, fb1, fb1, bb0, bb1);
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
      };

      const shirtLathePts = officeShirtPts.map(([r, y]) => new THREE.Vector2(r, y));
      const shirtMesh = new THREE.Mesh(
        new THREE.LatheGeometry(shirtLathePts, 28),
        crispWhiteMat,
      );
      shirtMesh.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(shirtMesh);

      // Tailored neck stand + wrap-around folded collar
      const collarStand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.15, 0.032, 24),
        crispWhiteMat,
      );
      collarStand.position.set(0, 0.436, 0);
      this.torsoOutfitGroup.add(collarStand);

      const collarWrapPts = [
        new THREE.Vector2(0.148, 0.448),
        new THREE.Vector2(0.192, 0.412),
      ];
      const collarWrap = new THREE.Mesh(
        new THREE.LatheGeometry(collarWrapPts, 24, 0.28, Math.PI * 2 - 0.56),
        createToonMaterial('#FFFFFF', { side: THREE.DoubleSide }),
      );
      collarWrap.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(collarWrap);

      // Crisp contoured front collar lapels (left & right) with subtle edge backing
      for (const side of [-1, 1]) {
        const innerX = side * 0.012;
        const midX = side * 0.056;
        const outerX = side * 0.088;
        const makeCollarSlices = (zOff: number, thickness: number, pad: number) => [
          {
            y: 0.436,
            leftX: side < 0 ? midX - pad : innerX - pad * 0.3,
            rightX: side < 0 ? innerX + pad * 0.3 : midX + pad,
            zOff,
            thickness,
          },
          {
            y: 0.421,
            leftX: side < 0 ? outerX - pad : side * 0.018 - pad * 0.3,
            rightX: side < 0 ? side * 0.018 + pad * 0.3 : outerX + pad,
            zOff,
            thickness,
          },
          {
            y: 0.405,
            leftX: side < 0 ? side * 0.072 - pad : side * 0.032,
            rightX: side < 0 ? side * 0.032 : side * 0.072 + pad,
            zOff,
            thickness,
          },
          {
            y: 0.394,
            leftX: side < 0 ? side * 0.058 - 0.004 : side * 0.052,
            rightX: side < 0 ? side * 0.052 : side * 0.058 + 0.004,
            zOff,
            thickness,
          },
        ];
        const backing = new THREE.Mesh(
          buildChestContouredPrism(makeCollarSlices(0.002, 0.003, 0.003), 3),
          collarShadowMat,
        );
        const flap = new THREE.Mesh(
          buildChestContouredPrism(makeCollarSlices(0.004, 0.007, 0), 3),
          crispWhiteMat,
        );
        this.torsoOutfitGroup.add(backing, flap);
      }

      // Tailored crisp white long sleeves with clean flat wrist cuffs
      const buildOfficeSleeve = (pivotOutfit: THREE.Group) => {
        const shoulderBall = new THREE.Mesh(
          new THREE.SphereGeometry(0.072, 16, 12),
          crispWhiteMat,
        );
        shoulderBall.scale.set(0.95, 0.92, 0.95);
        pivotOutfit.add(shoulderBall);
        const sleeveCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.071, 0.063, 0.175, 16),
          crispWhiteMat,
        );
        sleeveCyl.position.y = -0.0875;
        pivotOutfit.add(sleeveCyl);
        const cuff = new THREE.Mesh(
          new THREE.CylinderGeometry(0.066, 0.066, 0.028, 16),
          cuffMat,
        );
        cuff.position.y = -0.176;
        pivotOutfit.add(cuff);
      };
      buildOfficeSleeve(this.armRightOutfitGroup);
      buildOfficeSleeve(this.armLeftOutfitGroup);

      if (activeSet === 'office-female') {
        // Công Sở Nữ: Sơ mi trắng nơ + chân váy công sở
        const bowMat = createToonMaterial('#E11D48');
        const bowKnotMat = createToonMaterial('#BE123C');
        const skirtMat = createToonMaterial('#1E2028');
        const beltMat = createToonMaterial('#101216');
        const goldMat = createToonMaterial('#F59E0B');

        // Subtle front shirt placket + pearl buttons flush on chest
        const placketMesh = new THREE.Mesh(
          buildChestContouredPrism(
            [
              { y: 0.37, leftX: -0.015, rightX: 0.015, zOff: 0.002, thickness: 0.004 },
              { y: 0.28, leftX: -0.015, rightX: 0.015, zOff: 0.002, thickness: 0.004 },
              { y: 0.2, leftX: -0.015, rightX: 0.015, zOff: 0.002, thickness: 0.004 },
              { y: 0.115, leftX: -0.015, rightX: 0.015, zOff: 0.002, thickness: 0.004 },
            ],
            2,
          ),
          cuffMat,
        );
        this.torsoOutfitGroup.add(placketMesh);

        const btnGeo = new THREE.SphereGeometry(0.011, 10, 8);
        btnGeo.scale(1, 1, 0.55);
        for (const by of [0.265, 0.185]) {
          const btn = new THREE.Mesh(btnGeo, collarShadowMat);
          btn.position.set(0, by, officeFrontZ(0, by) + 0.008);
          this.torsoOutfitGroup.add(btn);
        }

        // Cute plump ribbon bow at collar ("nơ") contoured to upper chest
        const bowY = 0.402;
        const bowZ = officeFrontZ(0, bowY) + 0.016;
        const bowGroup = new THREE.Group();
        bowGroup.position.set(0, bowY, bowZ);
        bowGroup.rotation.x = -0.34;

        const bowKnot = new THREE.Mesh(
          new THREE.SphereGeometry(0.022, 14, 12),
          bowKnotMat,
        );
        bowKnot.scale.set(1.05, 0.9, 0.72);
        bowGroup.add(bowKnot);

        for (const side of [-1, 1]) {
          const loop = new THREE.Mesh(
            new THREE.SphereGeometry(0.032, 16, 12),
            bowMat,
          );
          loop.scale.set(1.38, 0.72, 0.52);
          loop.position.set(side * 0.045, 0.002, -0.003);
          loop.rotation.y = side * -0.22;
          loop.rotation.z = side * 0.12;
          bowGroup.add(loop);

          const crease = new THREE.Mesh(
            new THREE.SphereGeometry(0.014, 10, 8),
            bowKnotMat,
          );
          crease.scale.set(1.2, 0.34, 0.45);
          crease.position.set(side * 0.036, 0.002, 0.008);
          crease.rotation.z = side * 0.12;
          bowGroup.add(crease);
        }
        this.torsoOutfitGroup.add(bowGroup);

        // Two contoured ribbon tails draping smoothly along the shirt
        for (const side of [-1, 1]) {
          const tailSlices = [
            { y: 0.398, leftX: side * 0.004, rightX: side * 0.022, zOff: 0.006, thickness: 0.007 },
            { y: 0.365, leftX: side * 0.01, rightX: side * 0.032, zOff: 0.006, thickness: 0.007 },
            { y: 0.33, leftX: side * 0.016, rightX: side * 0.038, zOff: 0.006, thickness: 0.007 },
          ].map((s) => ({
            ...s,
            leftX: Math.min(s.leftX, s.rightX),
            rightX: Math.max(s.leftX, s.rightX),
          }));
          const tailMesh = new THREE.Mesh(
            buildChestContouredPrism(tailSlices, 2),
            bowMat,
          );
          this.torsoOutfitGroup.add(tailMesh);
        }

        // High-waisted dark office skirt sitting cleanly OUTSIDE tucked shirt (zero z-fighting)
        const skirtPts = [
          new THREE.Vector2(0.246, 0.112),
          new THREE.Vector2(0.272, 0.109),
          new THREE.Vector2(0.284, 0.04),
          new THREE.Vector2(0.312, -0.055),
          new THREE.Vector2(0.336, -0.12),
          new THREE.Vector2(0.278, -0.12),
          new THREE.Vector2(0.236, 0.025),
        ];
        const skirt = new THREE.Mesh(
          new THREE.LatheGeometry(skirtPts, 28),
          skirtMat,
        );
        skirt.scale.set(1.03, 1, 0.96);
        this.pelvisOutfitGroup.add(skirt);

        const belt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.278, 0.28, 0.026, 26),
          beltMat,
        );
        belt.scale.set(1.03, 1, 0.96);
        belt.position.set(0, 0.094, 0);
        this.pelvisOutfitGroup.add(belt);

        const buckle = new THREE.Mesh(
          new THREE.BoxGeometry(0.044, 0.026, 0.014),
          goldMat,
        );
        buckle.position.set(0, 0.094, 0.271);
        this.pelvisOutfitGroup.add(buckle);

        const bloomers = new THREE.Mesh(
          new THREE.CylinderGeometry(0.21, 0.185, 0.09, 18),
          crispWhiteMat,
        );
        bloomers.position.set(0, -0.045, 0);
        this.pelvisOutfitGroup.add(bloomers);
      } else {
        // Công Sở Nam: Sơ mi trắng cà vạt ĐEN + quần đen dài
        const tieMat = createToonMaterial('#18181B');
        const tieKnotMat = createToonMaterial('#111114');
        const blackPantsMat = createToonMaterial('#1A1B20');
        const beltMat = createToonMaterial('#0D0E12');
        const silverMat = createToonMaterial('#CBD5E1');

        // Windsor tie knot snugly seated between crisp white collar flaps
        const knotMesh = new THREE.Mesh(
          buildChestContouredPrism(
            [
              { y: 0.426, leftX: -0.022, rightX: 0.022, zOff: 0.008, thickness: 0.014 },
              { y: 0.411, leftX: -0.025, rightX: 0.025, zOff: 0.008, thickness: 0.015 },
              { y: 0.394, leftX: -0.015, rightX: 0.015, zOff: 0.007, thickness: 0.013 },
            ],
            3,
          ),
          tieKnotMat,
        );
        this.torsoOutfitGroup.add(knotMesh);

        // Curved 12-slice BLACK necktie hugging the entire chest contour without sinking or floating
        const tieRowSpecs: Array<[number, number]> = [
          [0.396, 0.014],
          [0.37, 0.018],
          [0.34, 0.022],
          [0.305, 0.026],
          [0.27, 0.029],
          [0.235, 0.032],
          [0.2, 0.035],
          [0.172, 0.037],
          [0.15, 0.021],
          [0.132, 0.002],
        ];
        const tieBlade = new THREE.Mesh(
          buildChestContouredPrism(
            tieRowSpecs.map(([y, hw]) => ({
              y,
              leftX: -hw,
              rightX: hw,
              zOff: 0.005,
              thickness: 0.01,
            })),
            4,
          ),
          tieMat,
        );
        this.torsoOutfitGroup.add(tieBlade);

        // Subtle silver tie clip flush across tie blade
        const clipY = 0.27;
        const tieClip = new THREE.Mesh(
          new THREE.BoxGeometry(0.044, 0.008, 0.009),
          silverMat,
        );
        tieClip.position.set(0.006, clipY, officeFrontZ(0, clipY) + 0.017);
        this.torsoOutfitGroup.add(tieClip);

        // High-waisted black dress trousers sitting cleanly OUTSIDE tucked shirt (zero z-fighting)
        const pantsWaistPts = [
          new THREE.Vector2(0.246, 0.112),
          new THREE.Vector2(0.272, 0.109),
          new THREE.Vector2(0.27, 0.02),
          new THREE.Vector2(0.258, -0.03),
          new THREE.Vector2(0.001, -0.032),
        ];
        const hipBand = new THREE.Mesh(
          new THREE.LatheGeometry(pantsWaistPts, 26),
          blackPantsMat,
        );
        hipBand.scale.set(1.03, 1, 0.95);
        this.pelvisOutfitGroup.add(hipBand);

        const belt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.278, 0.278, 0.026, 26),
          beltMat,
        );
        belt.scale.set(1.03, 1, 0.95);
        belt.position.set(0, 0.094, 0);
        this.pelvisOutfitGroup.add(belt);

        const buckle = new THREE.Mesh(
          new THREE.BoxGeometry(0.044, 0.026, 0.014),
          silverMat,
        );
        buckle.position.set(0, 0.094, 0.268);
        this.pelvisOutfitGroup.add(buckle);

        const pantLegGeo = new THREE.CylinderGeometry(0.098, 0.088, 0.228, 18);
        const legR = new THREE.Mesh(pantLegGeo, blackPantsMat);
        legR.position.set(0, -0.114, 0);
        this.legRightOutfitGroup.add(legR);
        this.legLeftOutfitGroup.add(legR.clone());
      }
    } else {
      // --- 1. MODULAR TOPS ---
      if (outfit.top === 'explorer-vest') {
      // Base cream long-sleeve shirt
      const shirtPts = [
        new THREE.Vector2(0.001, 0.025),
        new THREE.Vector2(0.262, 0.035),
        new THREE.Vector2(0.26, 0.24),
        new THREE.Vector2(0.208, 0.4),
        new THREE.Vector2(0.14, 0.445),
        new THREE.Vector2(0.001, 0.45),
      ];
      const shirtMesh = new THREE.Mesh(
        new THREE.LatheGeometry(shirtPts, 24),
        shirtUnderMat,
      );
      shirtMesh.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(shirtMesh);

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.018, 8, 20),
        shirtUnderMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.435, 0);
      this.torsoOutfitGroup.add(collar);

      // Clean SINGLE-SHELL Explorer Vest using matching Lathe profile (+0.016 clearance, zero jagged rips!)
      const vestPts = [
        new THREE.Vector2(0.278, 0.035),
        new THREE.Vector2(0.276, 0.24),
        new THREE.Vector2(0.224, 0.405),
        new THREE.Vector2(0.158, 0.442),
      ];
      // phi=0 is +Z (front center); leave clean 0.72 rad front opening!
      const vestGeo = new THREE.LatheGeometry(
        vestPts,
        24,
        0.38,
        Math.PI * 2 - 0.76,
      );
      const vestMat = createToonMaterial(outfit.topColor, {
        side: THREE.DoubleSide,
      });
      const vestMesh = new THREE.Mesh(vestGeo, vestMat);
      vestMesh.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(vestMesh);

      buildSmoothSleeve(this.armRightOutfitGroup, shirtUnderMat, false);
      buildSmoothSleeve(this.armLeftOutfitGroup, shirtUnderMat, false);
    } else if (outfit.top === 'cozy-sweater') {
      const sweaterPts = [
        new THREE.Vector2(0.001, 0.025),
        new THREE.Vector2(0.278, 0.035),
        new THREE.Vector2(0.275, 0.24),
        new THREE.Vector2(0.218, 0.405),
        new THREE.Vector2(0.145, 0.445),
        new THREE.Vector2(0.001, 0.45),
      ];
      const sweaterMesh = new THREE.Mesh(
        new THREE.LatheGeometry(sweaterPts, 24),
        topMat,
      );
      sweaterMesh.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(sweaterMesh);

      // Peter-Pan cream collar flaps
      const collarL = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 14, 10),
        shirtUnderMat,
      );
      collarL.scale.set(1.25, 0.35, 0.9);
      collarL.position.set(-0.075, 0.425, 0.135);
      collarL.rotation.set(0.45, 0.25, -0.22);

      const collarR = collarL.clone();
      collarR.position.x = 0.075;
      collarR.rotation.y = -0.25;
      collarR.rotation.z = 0.22;
      this.torsoOutfitGroup.add(collarL, collarR);

      const neckTrim = new THREE.Mesh(
        new THREE.TorusGeometry(0.142, 0.016, 8, 20),
        shirtUnderMat,
      );
      neckTrim.rotation.x = Math.PI / 2;
      neckTrim.position.set(0, 0.44, 0);
      this.torsoOutfitGroup.add(neckTrim);

      const btnGeo = new THREE.SphereGeometry(0.019, 10, 8);
      btnGeo.scale(1, 1, 0.55);
      const btn1 = new THREE.Mesh(btnGeo, shirtUnderMat);
      btn1.position.set(0, 0.31, 0.245);
      const btn2 = new THREE.Mesh(btnGeo, shirtUnderMat);
      btn2.position.set(0, 0.22, 0.262);
      this.torsoOutfitGroup.add(btn1, btn2);

      buildSmoothSleeve(this.armRightOutfitGroup, topMat, false);
      buildSmoothSleeve(this.armLeftOutfitGroup, topMat, false);
    } else if (outfit.top === 'garden-overalls') {
      // Tailored striped tee + smooth curved overalls bib + curved shoulder straps!
      const teePts = [
        new THREE.Vector2(0.001, 0.025),
        new THREE.Vector2(0.262, 0.035),
        new THREE.Vector2(0.26, 0.24),
        new THREE.Vector2(0.208, 0.4),
        new THREE.Vector2(0.14, 0.445),
        new THREE.Vector2(0.001, 0.45),
      ];
      const teeMesh = new THREE.Mesh(
        new THREE.LatheGeometry(teePts, 24),
        shirtUnderMat,
      );
      teeMesh.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(teeMesh);

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.018, 8, 20),
        topMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.435, 0);
      this.torsoOutfitGroup.add(collar);

      // Lower denim waist wrap seamlessly matching bib
      const waistWrapPts = [
        new THREE.Vector2(0.278, 0.025),
        new THREE.Vector2(0.278, 0.14),
      ];
      const waistWrap = new THREE.Mesh(
        new THREE.LatheGeometry(waistWrapPts, 24),
        createToonMaterial(outfit.topColor, { side: THREE.DoubleSide }),
      );
      waistWrap.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(waistWrap);

      // Curved front bib hugging the chest smoothly (NO blocky box!)
      const bibPts = [
        new THREE.Vector2(0.278, 0.135),
        new THREE.Vector2(0.264, 0.26),
        new THREE.Vector2(0.242, 0.34),
      ];
      const bibGeo = new THREE.LatheGeometry(bibPts, 14, -0.42, 0.84);
      const bibMesh = new THREE.Mesh(
        bibGeo,
        createToonMaterial(outfit.topColor, { side: THREE.DoubleSide }),
      );
      bibMesh.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(bibMesh);

      // Curved back bib
      const backBibGeo = new THREE.LatheGeometry(
        bibPts,
        14,
        Math.PI - 0.42,
        0.84,
      );
      const backBibMesh = new THREE.Mesh(
        backBibGeo,
        createToonMaterial(outfit.topColor, { side: THREE.DoubleSide }),
      );
      backBibMesh.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(backBibMesh);

      // Curved TubeGeometry straps over both shoulders
      const buildStrap = (xSign: number) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(xSign * 0.095, 0.32, 0.215),
          new THREE.Vector3(xSign * 0.115, 0.435, 0.09),
          new THREE.Vector3(xSign * 0.115, 0.435, -0.09),
          new THREE.Vector3(xSign * 0.095, 0.32, -0.215),
        ]);
        const strap = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 14, 0.025, 8, false),
          topMat,
        );
        strap.scale.set(1.2, 0.65, 1);
        this.torsoOutfitGroup.add(strap);
      };
      buildStrap(-1);
      buildStrap(1);

      // Brass buttons & cute front pocket
      const btnGeo = new THREE.SphereGeometry(0.02, 10, 8);
      const btnL = new THREE.Mesh(btnGeo, trimMat);
      btnL.position.set(-0.088, 0.305, 0.236);
      const btnR = btnL.clone();
      btnR.position.x = 0.088;
      this.torsoOutfitGroup.add(btnL, btnR);

      const pocketPts = [
        new THREE.Vector2(0.285, 0.155),
        new THREE.Vector2(0.28, 0.245),
      ];
      const pocket = new THREE.Mesh(
        new THREE.LatheGeometry(pocketPts, 10, -0.24, 0.48),
        createToonMaterial(
          new THREE.Color(outfit.topColor).multiplyScalar(0.86).getStyle(),
          { side: THREE.DoubleSide },
        ),
      );
      pocket.scale.set(1.03, 1, 0.95);
      this.torsoOutfitGroup.add(pocket);

      buildSmoothSleeve(this.armRightOutfitGroup, shirtUnderMat, true);
      buildSmoothSleeve(this.armLeftOutfitGroup, shirtUnderMat, true);
    } else {
      // Forest Hoodie — Full generous folded hood behind neck + drawstrings + curved pocket!
      const hoodiePts = [
        new THREE.Vector2(0.001, 0.025),
        new THREE.Vector2(0.28, 0.038),
        new THREE.Vector2(0.278, 0.24),
        new THREE.Vector2(0.22, 0.41),
        new THREE.Vector2(0.15, 0.448),
        new THREE.Vector2(0.001, 0.452),
      ];
      const hoodieMesh = new THREE.Mesh(
        new THREE.LatheGeometry(hoodiePts, 24),
        topMat,
      );
      hoodieMesh.scale.set(1.03, 1, 0.96);
      this.torsoOutfitGroup.add(hoodieMesh);

      // Plump cozy folded hood resting naturally behind shoulders & neck
      const hoodBack = new THREE.Mesh(
        new THREE.SphereGeometry(0.215, 22, 16),
        topMat,
      );
      hoodBack.scale.set(1.16, 0.7, 0.92);
      hoodBack.position.set(0, 0.405, -0.145);
      hoodBack.rotation.x = 0.36;
      this.torsoOutfitGroup.add(hoodBack);

      // Soft front neck cowl ring
      const cowl = new THREE.Mesh(
        new THREE.TorusGeometry(0.148, 0.034, 10, 22),
        topMat,
      );
      cowl.rotation.x = Math.PI / 2 + 0.14;
      cowl.position.set(0, 0.435, 0.012);
      this.torsoOutfitGroup.add(cowl);

      // Drawstrings cleanly in front of chest
      const stringGeo = new THREE.CapsuleGeometry(0.008, 0.095, 4, 8);
      const strL = new THREE.Mesh(stringGeo, shirtUnderMat);
      strL.position.set(-0.05, 0.355, 0.218);
      strL.rotation.x = -0.25;
      const strR = strL.clone();
      strR.position.x = 0.05;
      this.torsoOutfitGroup.add(strL, strR);

      // Curved kangaroo pocket hugging tummy cleanly
      const pocketPts = [
        new THREE.Vector2(0.288, 0.085),
        new THREE.Vector2(0.284, 0.205),
      ];
      const pocket = new THREE.Mesh(
        new THREE.LatheGeometry(pocketPts, 12, -0.45, 0.9),
        createToonMaterial(
          new THREE.Color(outfit.topColor).multiplyScalar(0.86).getStyle(),
          { side: THREE.DoubleSide },
        ),
      );
      pocket.scale.set(1.03, 1, 0.96);
      this.torsoOutfitGroup.add(pocket);

      buildSmoothSleeve(this.armRightOutfitGroup, topMat, false);
      buildSmoothSleeve(this.armLeftOutfitGroup, topMat, false);
    }

    // --- 2. BOTTOMS ---
    if (outfit.bottom === 'adventure-shorts') {
      const hipBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.254, 0.252, 0.13, 22),
        bottomMat,
      );
      hipBand.scale.set(1.03, 1, 0.95);
      hipBand.position.set(0, 0.035, 0);
      this.pelvisOutfitGroup.add(hipBand);

      const shortLegGeo = new THREE.CylinderGeometry(0.098, 0.108, 0.135, 16);
      const legL = new THREE.Mesh(shortLegGeo, bottomMat);
      legL.position.set(0, -0.065, 0);
      this.legRightOutfitGroup.add(legL);
      this.legLeftOutfitGroup.add(legL.clone());
    } else if (outfit.bottom === 'pleated-skirt') {
      const skirtPts = [
        new THREE.Vector2(0.245, 0.085),
        new THREE.Vector2(0.295, 0.015),
        new THREE.Vector2(0.36, -0.125),
        new THREE.Vector2(0.29, -0.125),
        new THREE.Vector2(0.23, 0.03),
      ];
      const skirt = new THREE.Mesh(
        new THREE.LatheGeometry(skirtPts, 28),
        bottomMat,
      );
      skirt.scale.set(1.03, 1, 0.96);
      this.pelvisOutfitGroup.add(skirt);

      const bloomers = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.195, 0.10, 18),
        shirtUnderMat,
      );
      bloomers.position.set(0, -0.04, 0);
      this.pelvisOutfitGroup.add(bloomers);
    } else {
      const hipBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.254, 0.252, 0.13, 22),
        bottomMat,
      );
      hipBand.scale.set(1.03, 1, 0.95);
      hipBand.position.set(0, 0.035, 0);
      this.pelvisOutfitGroup.add(hipBand);

      const pantLegGeo = new THREE.CylinderGeometry(0.098, 0.094, 0.215, 16);
      const legL = new THREE.Mesh(pantLegGeo, bottomMat);
      legL.position.set(0, -0.108, 0);
      this.legRightOutfitGroup.add(legL);
      this.legLeftOutfitGroup.add(legL.clone());
      }
    }

    // --- 2B. SHOES (Giày mặc định / Giày công sở nam & nữ — form tròn mượt, không đế vuông đệm dưới) ---
    const buildShoeOnLeg = (legGroup: THREE.Group, isRightLeg: boolean) => {
      if (activeShoes === 'office-male') {
        const sockMat = createToonMaterial('#FFFFFF');
        const leatherMat = createToonMaterial('#1C1D22');
        const collarMat = createToonMaterial('#2A2C34');
        const laceMat = createToonMaterial('#64748B');

        const sock = new THREE.Mesh(
          new THREE.CylinderGeometry(0.074, 0.073, 0.052, 16),
          sockMat,
        );
        sock.position.set(0, -0.245, 0);
        legGroup.add(sock);

        const shoe = new THREE.Mesh(
          new THREE.SphereGeometry(0.098, 22, 16),
          leatherMat,
        );
        shoe.scale.set(0.94, 0.76, 1.34);
        shoe.position.set(0, -0.306, 0.045);
        legGroup.add(shoe);

        const collarRim = new THREE.Mesh(
          new THREE.TorusGeometry(0.075, 0.008, 8, 18),
          collarMat,
        );
        collarRim.rotation.x = Math.PI / 2 - 0.1;
        collarRim.position.set(0, -0.244, 0.008);
        legGroup.add(collarRim);

        const laceGeo = new THREE.CapsuleGeometry(0.005, 0.036, 4, 8);
        laceGeo.rotateZ(Math.PI / 2);
        const lace1 = new THREE.Mesh(laceGeo, laceMat);
        lace1.position.set(0, -0.231, 0.068);
        const lace2 = new THREE.Mesh(laceGeo.clone(), laceMat);
        lace2.position.set(0, -0.236, 0.095);
        legGroup.add(lace1, lace2);
      } else if (activeShoes === 'office-female') {
        const sockMat = createToonMaterial('#FFFFFF');
        const pumpMat = createToonMaterial('#1E1B1D');
        const buckleMat = createToonMaterial('#F59E0B');

        const sock = new THREE.Mesh(
          new THREE.CylinderGeometry(0.074, 0.072, 0.052, 16),
          sockMat,
        );
        sock.position.set(0, -0.245, 0);
        legGroup.add(sock);

        const shoe = new THREE.Mesh(
          new THREE.SphereGeometry(0.096, 22, 16),
          pumpMat,
        );
        shoe.scale.set(0.92, 0.75, 1.28);
        shoe.position.set(0, -0.307, 0.042);
        legGroup.add(shoe);

        const strap = new THREE.Mesh(
          new THREE.TorusGeometry(0.084, 0.0085, 8, 20, Math.PI),
          pumpMat,
        );
        strap.scale.set(1.04, 0.68, 1.0);
        strap.position.set(0, -0.282, 0.035);
        legGroup.add(strap);

        const buckle = new THREE.Mesh(
          new THREE.SphereGeometry(0.011, 10, 8),
          buckleMat,
        );
        buckle.scale.set(0.5, 0.9, 1.0);
        buckle.position.set(isRightLeg ? -0.084 : 0.084, -0.266, 0.035);
        legGroup.add(buckle);
      } else {
        const defaultShoeMat = createToonMaterial(
          this.species === 'dog' ? '#6B442A' : '#CF788C',
        );
        const shoeMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.098, 20, 14),
          defaultShoeMat,
        );
        shoeMesh.scale.set(0.98, 0.78, 1.3);
        shoeMesh.position.set(0, -0.305, 0.042);
        legGroup.add(shoeMesh);
      }
    };
    buildShoeOnLeg(this.legRightOutfitGroup, true);
    buildShoeOnLeg(this.legLeftOutfitGroup, false);

    // --- 3. HATS (Straw hat & Pot hat genuinely COVER/WRAP the head crown!) ---
    const isRabbit = this.species === 'rabbit';
    const headRadius = isRabbit ? 0.385 : 0.405;
    const headCenterY = isRabbit ? 0.365 : 0.385;

    if (outfit.hat === 'pot-hat') {
      const potMat = createToonMaterial('#B66248');
      const potRimMat = createToonMaterial('#E2B45C');
      const potGroup = new THREE.Group();
      // Pull pot down onto the upper head dome so it wraps over the forehead!
      potGroup.position.set(0, headCenterY + headRadius * 0.56, -0.02);
      potGroup.rotation.x = -0.18;

      const rScale = isRabbit ? 0.94 : 1.0;
      potGroup.scale.setScalar(rScale);

      const potBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.42, 0.34, 22),
        potMat,
      );
      potBody.position.y = 0.12;
      potGroup.add(potBody);

      const potRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.415, 0.042, 10, 24),
        potRimMat,
      );
      potRim.rotation.x = Math.PI / 2;
      potRim.position.y = -0.04;
      potGroup.add(potRim);

      const knobL = new THREE.Mesh(
        new THREE.ConeGeometry(0.065, 0.13, 10),
        potMat,
      );
      knobL.position.set(-0.22, 0.28, 0);
      knobL.rotation.z = 0.45;
      const knobR = knobL.clone();
      knobR.position.x = 0.22;
      knobR.rotation.z = -0.45;
      potGroup.add(knobL, knobR);

      this.hatAnchor.add(potGroup);
    } else if (outfit.hat === 'straw-hat') {
      const strawMat = createToonMaterial('#E9C87B');
      const ribbonMat = createToonMaterial('#D95D5D');
      const hatGroup = new THREE.Group();
      // Sit low & snugly around the head crown above eyes!
      hatGroup.position.set(0, headCenterY + headRadius * 0.62, -0.015);
      hatGroup.rotation.x = -0.14;
      hatGroup.scale.setScalar(isRabbit ? 0.95 : 1.0);

      // Slightly curved wide brim wrapping around head
      const brimPts = [
        new THREE.Vector2(0.36, 0.0),
        new THREE.Vector2(0.54, -0.015),
        new THREE.Vector2(0.7, -0.055),
        new THREE.Vector2(0.69, -0.08),
        new THREE.Vector2(0.52, -0.04),
        new THREE.Vector2(0.35, -0.025),
      ];
      const brim = new THREE.Mesh(
        new THREE.LatheGeometry(brimPts, 28),
        strawMat,
      );
      hatGroup.add(brim);

      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.39, 0.23, 24),
        strawMat,
      );
      crown.position.y = 0.1;
      hatGroup.add(crown);

      const ribbon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.382, 0.395, 0.055, 24),
        ribbonMat,
      );
      ribbon.position.y = 0.025;
      hatGroup.add(ribbon);

      this.hatAnchor.add(hatGroup);
    } else if (outfit.hat === 'beret') {
      const beretMat = createToonMaterial('#E47B6B');
      const stemMat = createToonMaterial('#5A3825');
      const beretGroup = new THREE.Group();

      if (isRabbit) {
        beretGroup.position.set(0.0, 0.71, 0.075);
        beretGroup.rotation.x = 0.18;
        beretGroup.rotation.z = -0.1;
        beretGroup.scale.setScalar(0.82);
      } else {
        beretGroup.position.set(0.06, 0.74, -0.01);
        beretGroup.rotation.z = -0.22;
        beretGroup.rotation.x = -0.12;
      }

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.23, 20, 14),
        beretMat,
      );
      cap.scale.set(1.15, 0.44, 1.12);
      beretGroup.add(cap);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.022, 0.07, 8),
        stemMat,
      );
      stem.position.y = 0.12;
      beretGroup.add(stem);

      this.hatAnchor.add(beretGroup);
    }

    // --- 4. PROPS & EQUIPPED TOOL (Held cleanly in Character's RIGHT Hand, -X side!) ---
    if (this.holdingWorldWateringCan) {
      const canGroup = buildWateringCanMesh();
      canGroup.position.set(-0.02, -0.01, 0.03);
      canGroup.rotation.set(0.08, 0.06, 0.08);
      this.activeToolGroup = canGroup;
      this.handAnchorRight.add(canGroup);
    } else if (this.equippedToolId === 'tool_rod_wood') {
      const rodResult = buildDetailedFishingRodMesh('wood');
      rodResult.group.position.set(-0.015, -0.005, 0.025);
      rodResult.group.rotation.set(Math.PI * 0.28, -0.14, 0.68);
      rodResult.setIdleLineVisible(this.fishingPose === 'none');
      this.rodRig = rodResult;
      this.activeToolGroup = rodResult.group;
      this.handAnchorRight.add(rodResult.group);
    } else if (this.equippedToolId === 'tool_net_wood') {
      const netGroup = buildBugNetMesh('wood');
      netGroup.position.set(-0.026, -0.018, 0.022);
      netGroup.rotation.set(-0.18, 0.06, 0.24);
      this.activeToolGroup = netGroup;
      this.handAnchorRight.add(netGroup);
    } else if (this.equippedToolId === 'tool_tongs_wood') {
      const tongsResult = buildTongsMesh();
      tongsResult.group.position.set(0, 0, 0);
      tongsResult.setOpenAmount(0.28);
      this.tongsRig = tongsResult;
      this.activeToolGroup = tongsResult.group;
      this.twoHandAnchor.add(tongsResult.group);
    } else if (this.equippedToolId) {
      const toolGroup = buildTool3DMesh(this.equippedToolId);
      toolGroup.position.set(-0.02, -0.01, 0.035);
      toolGroup.rotation.set(Math.PI * 0.42, 0.16, -0.1);
      this.activeToolGroup = toolGroup;
      this.handAnchorRight.add(toolGroup);
    }
    if (outfit.prop === 'wooden-stick' && !this.equippedToolId && !this.holdingWorldWateringCan) {
      const woodMat = createToonMaterial('#8B5E3B');
      const stickGroup = new THREE.Group();
      stickGroup.rotation.x = Math.PI * 0.35;
      stickGroup.position.set(-0.01, -0.01, 0.03);

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.028, 0.68, 10),
        woodMat,
      );
      shaft.position.y = 0.25;
      stickGroup.add(shaft);

      const forkL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.022, 0.19, 10),
        woodMat,
      );
      forkL.position.set(-0.042, 0.59, 0);
      forkL.rotation.z = 0.48;
      const forkR = forkL.clone();
      forkR.position.x = 0.042;
      forkR.rotation.z = -0.48;
      stickGroup.add(forkL, forkR);

      this.handAnchorRight.add(stickGroup);
    } else if (outfit.prop === 'leaf-umbrella' && !this.equippedToolId && !this.holdingWorldWateringCan) {
      const stemMat = createToonMaterial('#6CA655');
      const stemNodeMat = createToonMaterial('#4E7E3D');
      const handleMat = createToonMaterial('#8B5B38');
      const twineMat = createToonMaterial('#E4C796');
      const leafMat = createToonMaterial('#4CA65A', { side: THREE.DoubleSide });
      const topVeinMat = createToonMaterial('#8BE06E');
      const underRibMat = createToonMaterial('#357843');
      const sproutLeafMat = createToonMaterial('#7CD263', { side: THREE.DoubleSide });
      const blossomMat = createToonMaterial('#F7A4BA');
      const blossomCoreMat = createToonMaterial('#FAE06B');
      const dewMat = createToonMaterial('#E6FBFF', {
        transparent: true,
        opacity: 0.9,
      });

      const umbGroup = new THREE.Group();
      umbGroup.position.set(-0.025, 0.0, 0.025);

      // Smooth carved wooden J-hook handle with cozy twine wrap held cleanly in paw
      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.023, 0.023, 0.16, 12),
        handleMat,
      );
      grip.position.y = -0.015;
      umbGroup.add(grip);

      const twineBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0255, 0.0255, 0.048, 12),
        twineMat,
      );
      twineBand.position.y = 0.048;
      umbGroup.add(twineBand);

      const hookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.085, 0),
        new THREE.Vector3(-0.024, -0.145, 0),
        new THREE.Vector3(-0.072, -0.135, 0.008),
      ]);
      const hook = new THREE.Mesh(
        new THREE.TubeGeometry(hookCurve, 12, 0.019, 8, false),
        handleMat,
      );
      umbGroup.add(hook);

      // Upright bamboo stalk beside head/ears/hat, curving gently only ABOVE head height to shade cleanly!
      const isCrownHat =
        outfit.hat === 'straw-hat' || outfit.hat === 'pot-hat';
      const stemHeight =
        isRabbit && !isCrownHat ? 1.56 : isCrownHat ? 1.4 : 1.34;
      const canopyOffsetX = 0.22;
      const canopyOffsetZ = -0.06;

      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.06, 0),
        new THREE.Vector3(0.0, stemHeight * 0.48, 0.0),
        new THREE.Vector3(0.03, stemHeight * 0.8, -0.02),
        new THREE.Vector3(canopyOffsetX, stemHeight, canopyOffsetZ),
      ]);
      const stemTube = new THREE.Mesh(
        new THREE.TubeGeometry(stemCurve, 20, 0.019, 10, false),
        stemMat,
      );
      umbGroup.add(stemTube);

      // Bamboo joint rings placed along the curved stalk
      for (const tNode of [0.28, 0.62, 0.88]) {
        const pt = stemCurve.getPoint(tNode);
        const tangent = stemCurve.getTangent(tNode).normalize();
        const nodeRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.024, 0.0055, 6, 12),
          stemNodeMat,
        );
        nodeRing.position.copy(pt);
        nodeRing.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 0, 1),
          tangent,
        );
        umbGroup.add(nodeRing);
      }

      // Cute sprouting side twig & twin baby leaves partway up the stalk
      const sproutPt = stemCurve.getPoint(0.46);
      const sproutGroup = new THREE.Group();
      sproutGroup.position.copy(sproutPt);

      const twigCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.055, 0.045, 0.025),
        new THREE.Vector3(-0.09, 0.078, 0.035),
      ]);
      sproutGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(twigCurve, 8, 0.007, 6, false),
          stemMat,
        ),
      );

      const buildSmallSproutLeaf = (scale: number, rotZ: number, rotY: number) => {
        const sLeaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.048, 12, 8),
          sproutLeafMat,
        );
        sLeaf.scale.set(1.45 * scale, 0.22 * scale, 0.78 * scale);
        sLeaf.rotation.set(0.18, rotY, rotZ);
        return sLeaf;
      };
      const miniLeafA = buildSmallSproutLeaf(1.0, 0.42, 0.3);
      miniLeafA.position.set(-0.115, 0.09, 0.042);
      const miniLeafB = buildSmallSproutLeaf(0.76, -0.25, -0.5);
      miniLeafB.position.set(-0.068, 0.072, 0.056);
      sproutGroup.add(miniLeafA, miniLeafB);
      umbGroup.add(sproutGroup);

      // Sculpted Large Scalloped 8-Lobe Botanical Leaf Canopy (generous 0.84m radius covering full head!)
      const canopyGroup = new THREE.Group();
      canopyGroup.position.set(canopyOffsetX, stemHeight + 0.015, canopyOffsetZ);
      canopyGroup.rotation.z = -0.05;
      canopyGroup.rotation.x = 0.03;

      const lobes = 8;
      const radialSegs = 12;
      const angularSegs = 64;
      const canopyRadius = 0.88;

      const positions: number[] = [];
      const indices: number[] = [];
      for (let i = 0; i <= radialSegs; i++) {
        const u = i / radialSegs;
        for (let j = 0; j <= angularSegs; j++) {
          const theta = (j / angularSegs) * Math.PI * 2;
          const lobeCos = Math.cos(lobes * theta);
          // Soft scalloped lotus-leaf margin + gentle organic leaf asymmetry
          const scallopedR =
            canopyRadius *
            u *
            (0.94 + 0.065 * lobeCos * Math.pow(u, 1.3)) *
            (1 + 0.03 * Math.cos(theta - 0.5));
          const x = Math.cos(theta) * scallopedR;
          const z = Math.sin(theta) * scallopedR;
          // Graceful dome arch + slight center dimple + subtle undulating rib pleats
          const baseArch = 0.24 * (1 - Math.pow(u, 1.65));
          const centerDimple = -0.024 * Math.exp(-u * u * 38);
          const veinPleat =
            0.015 * Math.sin(u * Math.PI) * lobeCos * Math.pow(u, 0.65);
          const y = baseArch + centerDimple + veinPleat - 0.04 * Math.pow(u, 2.2);
          positions.push(x, y, z);
        }
      }

      const stride = angularSegs + 1;
      for (let i = 0; i < radialSegs; i++) {
        for (let j = 0; j < angularSegs; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + (j + 1);
          const d = i * stride + (j + 1);
          indices.push(a, d, b);
          indices.push(b, d, c);
        }
      }

      const canopyGeo = new THREE.BufferGeometry();
      canopyGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3),
      );
      canopyGeo.setIndex(indices);
      canopyGeo.computeVertexNormals();

      const domeMesh = new THREE.Mesh(canopyGeo, leafMat);
      canopyGroup.add(domeMesh);

      // Wooden carved hub collar underneath where vine enters canopy
      const underHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.036, 0.055, 12),
        handleMat,
      );
      underHub.position.y = 0.19;
      canopyGroup.add(underHub);

      // Small hanging leaf-dew charm right beneath hub collar
      const charmDrop = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 10, 8),
        dewMat,
      );
      charmDrop.scale.set(0.85, 1.3, 0.85);
      charmDrop.position.set(-0.04, 0.145, 0.02);
      canopyGroup.add(charmDrop);

      // 8 delicate dual-sided botanical vein ribs along top & underside of every lobe
      for (let i = 0; i < lobes; i++) {
        const angle = (i / lobes) * Math.PI * 2;
        const tipR =
          canopyRadius * 0.96 * (1 + 0.03 * Math.cos(angle - 0.5));
        const midR = tipR * 0.54;
        const c = Math.cos(angle);
        const s = Math.sin(angle);

        const topVeinCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(c * 0.05, 0.228, s * 0.05),
          new THREE.Vector3(c * midR, 0.165, s * midR),
          new THREE.Vector3(c * tipR * 0.93, 0.008, s * tipR * 0.93),
        ]);
        canopyGroup.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(topVeinCurve, 10, 0.0085, 6, false),
            topVeinMat,
          ),
        );

        const underRibCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.195, 0),
          new THREE.Vector3(c * midR, 0.145, s * midR),
          new THREE.Vector3(c * tipR * 0.9, -0.008, s * tipR * 0.9),
        ]);
        canopyGroup.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(underRibCurve, 10, 0.0095, 6, false),
            underRibMat,
          ),
        );
      }

      // 3 glossy morning dewdrops resting naturally on different leaf lobes
      const dewSpots = [
        { ang: 0.42, rad: 0.52, y: 0.148, sc: 1.0 },
        { ang: 2.35, rad: 0.62, y: 0.104, sc: 0.82 },
        { ang: 4.5, rad: 0.44, y: 0.172, sc: 0.72 },
      ];
      for (const d of dewSpots) {
        const dew = new THREE.Mesh(
          new THREE.SphereGeometry(0.026 * d.sc, 12, 10),
          dewMat,
        );
        dew.scale.set(1.1, 0.75, 1.1);
        dew.position.set(
          Math.cos(d.ang) * d.rad,
          d.y,
          Math.sin(d.ang) * d.rad,
        );
        canopyGroup.add(dew);
      }

      // Cute 5-petal pastel blossom + curled vine tendril crowning the top dimple!
      const crownGroup = new THREE.Group();
      crownGroup.position.set(0, 0.228, 0);

      const calyx = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 12, 8),
        sproutLeafMat,
      );
      calyx.scale.set(1.2, 0.55, 1.2);
      crownGroup.add(calyx);

      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(
          new THREE.SphereGeometry(0.034, 10, 8),
          blossomMat,
        );
        petal.scale.set(1.05, 0.42, 0.82);
        petal.position.set(Math.cos(pa) * 0.044, 0.018, Math.sin(pa) * 0.044);
        petal.rotation.y = -pa;
        crownGroup.add(petal);
      }
      const flowerCenter = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 10, 8),
        blossomCoreMat,
      );
      flowerCenter.position.y = 0.026;
      crownGroup.add(flowerCenter);

      const tendrilCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.02, 0.02, -0.015),
        new THREE.Vector3(0.048, 0.085, -0.022),
        new THREE.Vector3(0.085, 0.095, 0.01),
        new THREE.Vector3(0.068, 0.065, 0.03),
      ]);
      crownGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(tendrilCurve, 12, 0.0085, 6, false),
          stemMat,
        ),
      );
      canopyGroup.add(crownGroup);

      umbGroup.add(canopyGroup);

      this.umbrellaStemGroup = umbGroup;
      this.handAnchorRight.add(umbGroup);
    } else if (outfit.prop === 'explorer-pack') {
      // Larger, plush, detailed Adventure Backpack (no shoulder straps)
      const packMainMat = createToonMaterial('#D98C45');
      const flapMat = createToonMaterial('#B96A2E');
      const pouchMat = createToonMaterial('#C87936');
      const strapMat = createToonMaterial('#6B4124');
      const buckleMat = createToonMaterial('#F0C860');
      const rollMat = createToonMaterial('#5F9C73');

      const packGroup = new THREE.Group();
      packGroup.position.set(0, 0.02, -0.08);

      // Helper for rounded beveled rectangular pack shapes
      const createRoundedBox = (
        w: number,
        h: number,
        d: number,
        r: number,
        mat: THREE.Material,
      ) => {
        const hw = w / 2 - r;
        const hh = h / 2 - r;
        const shape = new THREE.Shape();
        shape.moveTo(-hw, -hh - r);
        shape.lineTo(hw, -hh - r);
        shape.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
        shape.lineTo(hw + r, hh);
        shape.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
        shape.lineTo(-hw, hh + r);
        shape.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
        shape.lineTo(-hw - r, -hh);
        shape.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);

        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: d - r * 2,
          bevelEnabled: true,
          bevelThickness: r,
          bevelSize: r,
          bevelSegments: 4,
          curveSegments: 8,
        });
        geo.center();
        return new THREE.Mesh(geo, mat);
      };

      // Main generous backpack body
      const mainBag = createRoundedBox(0.38, 0.42, 0.21, 0.04, packMainMat);
      packGroup.add(mainBag);

      // Top overlapping rounded flap lid
      const topFlap = createRoundedBox(0.39, 0.14, 0.225, 0.032, flapMat);
      topFlap.position.set(0, 0.15, -0.01);
      topFlap.rotation.x = 0.06;
      packGroup.add(topFlap);

      // Two leather buckle straps + brass buckles on back flap
      for (const sx of [-0.095, 0.095]) {
        const leather = new THREE.Mesh(
          new THREE.BoxGeometry(0.038, 0.14, 0.025),
          strapMat,
        );
        leather.position.set(sx, 0.115, -0.125);
        packGroup.add(leather);

        const buckle = new THREE.Mesh(
          new THREE.BoxGeometry(0.048, 0.034, 0.032),
          buckleMat,
        );
        buckle.position.set(sx, 0.075, -0.128);
        packGroup.add(buckle);
      }

      // Lower plump front pocket pouch
      const lowerPocket = createRoundedBox(0.28, 0.16, 0.09, 0.025, pouchMat);
      lowerPocket.position.set(0, -0.095, -0.115);
      packGroup.add(lowerPocket);

      // Side pockets on left & right
      for (const sideX of [-0.205, 0.205]) {
        const sidePouch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.058, 0.17, 14),
          pouchMat,
        );
        sidePouch.position.set(sideX, -0.06, 0.0);
        packGroup.add(sidePouch);
      }

      // Cozy rolled sleeping mat strapped neatly atop the pack
      const bedroll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.072, 0.36, 16),
        rollMat,
      );
      bedroll.rotation.z = Math.PI / 2;
      bedroll.position.set(0, 0.265, 0.01);
      packGroup.add(bedroll);

      for (const rx of [-0.11, 0.11]) {
        const rollTie = new THREE.Mesh(
          new THREE.TorusGeometry(0.075, 0.011, 8, 16),
          strapMat,
        );
        rollTie.rotation.y = Math.PI / 2;
        rollTie.position.set(rx, 0.265, 0.01);
        packGroup.add(rollTie);
      }

      // Cute top grab handle loop
      const handleLoop = new THREE.Mesh(
        new THREE.TorusGeometry(0.05, 0.012, 8, 14, Math.PI),
        strapMat,
      );
      handleLoop.position.set(0, 0.22, -0.09);
      packGroup.add(handleLoop);

      this.backAnchor.add(packGroup);
    } else if (outfit.prop === 'pastel-parasol' && !this.equippedToolId) {
      const handleMat = createToonMaterial('#8B5E3B');
      const pinkMat = createToonMaterial('#F472B6', { side: THREE.DoubleSide });
      const creamMat = createToonMaterial('#FFF6FA', { side: THREE.DoubleSide });
      const goldMat = createToonMaterial('#F6C953');

      const paraGroup = new THREE.Group();
      paraGroup.position.set(-0.025, 0.0, 0.025);

      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.14, 10),
        handleMat,
      );
      grip.position.y = -0.015;
      paraGroup.add(grip);

      const stemHeight = isRabbit ? 1.46 : 1.28;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.019, stemHeight, 10),
        handleMat,
      );
      stem.position.y = stemHeight / 2 + 0.05;
      paraGroup.add(stem);

      const domeGroup = new THREE.Group();
      domeGroup.position.set(0.16, stemHeight + 0.03, -0.02);
      domeGroup.rotation.z = -0.04;

      // 8-gore striped pastel canopy
      const sliceAngle = (Math.PI * 2) / 8;
      for (let i = 0; i < 8; i++) {
        const gorePts = [
          new THREE.Vector2(0.001, 0.18),
          new THREE.Vector2(0.24, 0.14),
          new THREE.Vector2(0.48, 0.04),
          new THREE.Vector2(0.64, -0.06),
        ];
        const goreGeo = new THREE.LatheGeometry(
          gorePts,
          4,
          i * sliceAngle,
          sliceAngle + 0.02,
        );
        domeGroup.add(
          new THREE.Mesh(goreGeo, i % 2 === 0 ? pinkMat : creamMat),
        );
      }

      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.038, 10, 8),
        goldMat,
      );
      finial.position.y = 0.2;
      domeGroup.add(finial);

      paraGroup.add(domeGroup);
      this.umbrellaStemGroup = paraGroup;
      this.handAnchorRight.add(paraGroup);
    } else if (outfit.prop === 'star-lantern' && !this.equippedToolId) {
      const poleMat = createToonMaterial('#7C4E2E');
      const ironMat = createToonMaterial('#474D57');
      const glowMat = createToonMaterial('#FFF3A8', {
        emissive: '#FBBF24',
        emissiveIntensity: 0.72,
      });

      const lanGroup = new THREE.Group();
      lanGroup.position.set(-0.02, 0.0, 0.03);

      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.02, 0.44, 8),
        poleMat,
      );
      handle.rotation.x = Math.PI * 0.36;
      handle.position.set(0, 0.12, 0.14);
      lanGroup.add(handle);

      const body = new THREE.Group();
      body.position.set(0, 0.22, 0.34);

      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.1, 6),
        ironMat,
      );
      cord.position.y = -0.04;
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.07, 6),
        ironMat,
      );
      cap.position.y = -0.11;
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.075, 0.16, 6),
        glowMat,
      );
      glass.position.y = -0.22;
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.07, 0.03, 6),
        ironMat,
      );
      base.position.y = -0.31;

      body.add(cord, cap, glass, base);
      lanGroup.add(body);
      this.umbrellaStemGroup = body;
      this.handAnchorRight.add(lanGroup);
    }

    this.buildMountAttachments(outfit.mount ?? 'none');
    this.updateEarPlacementForHat(outfit.hat);
  }

  private buildMountAttachments(mount: OutfitConfig['mount']) {
    if (mount === 'dragon-poke') {
      const handle = buildCreatureStageMesh('egg_dragon_poke', 3);
      handle.root.position.set(0, 0, 0);
      this.dragonMountGroup.add(handle.root);
      this.dragonMountHandle = handle;
      return;
    }
    if (mount !== 'roller-skates') return;

    const whitePlateMat = createToonMaterial('#F8FAFC');
    const blackFrameMat = createToonMaterial('#18181B');
    const blackTireMat = createToonMaterial('#14161A');
    const whiteHubMat = createToonMaterial('#FFFFFF');

    const soleGeo = new THREE.BoxGeometry(0.168, 0.03, 0.248);
    const strapGeo = new THREE.BoxGeometry(0.178, 0.024, 0.044);
    const frameGeo = new THREE.BoxGeometry(0.112, 0.03, 0.19);
    const axleGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.168, 8);
    axleGeo.rotateZ(Math.PI / 2);
    const stopGeo = new THREE.CylinderGeometry(0.022, 0.03, 0.032, 10);
    const tireGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.036, 14);
    tireGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.04, 12);
    hubGeo.rotateZ(Math.PI / 2);
    const nutGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.044, 8);
    nutGeo.rotateZ(Math.PI / 2);

    const buildSkate = (targetGroup: THREE.Group) => {
      const sole = new THREE.Mesh(soleGeo, whitePlateMat);
      sole.position.set(0, -0.378, 0.042);
      targetGroup.add(sole);

      const ankleStrap = new THREE.Mesh(strapGeo, blackFrameMat);
      ankleStrap.position.set(0, -0.354, 0.008);
      targetGroup.add(ankleStrap);

      const toeStrap = new THREE.Mesh(strapGeo, blackFrameMat);
      toeStrap.position.set(0, -0.362, 0.105);
      targetGroup.add(toeStrap);

      const chassis = new THREE.Mesh(frameGeo, blackFrameMat);
      chassis.position.set(0, -0.405, 0.042);
      targetGroup.add(chassis);

      const frontStop = new THREE.Mesh(stopGeo, blackTireMat);
      frontStop.position.set(0, -0.422, 0.156);
      targetGroup.add(frontStop);

      for (const wz of [-0.025, 0.106]) {
        const axle = new THREE.Mesh(axleGeo, whitePlateMat);
        axle.position.set(0, -0.448, wz);
        targetGroup.add(axle);

        for (const wx of [-0.068, 0.068]) {
          const wheelPivot = new THREE.Group();
          wheelPivot.position.set(wx, -0.448, wz);

          const tire = new THREE.Mesh(tireGeo, blackTireMat);
          const hub = new THREE.Mesh(hubGeo, whiteHubMat);
          const nut = new THREE.Mesh(nutGeo, blackFrameMat);
          wheelPivot.add(tire, hub, nut);

          targetGroup.add(wheelPivot);
          this.skateWheels.push(wheelPivot);
        }
      }
    };

    buildSkate(this.mountRightGroup);
    buildSkate(this.mountLeftGroup);
  }

  private updateEarPlacementForHat(hat: OutfitConfig['hat']) {
    if (this.species === 'dog') {
      const hasCrownHat = hat === 'straw-hat' || hat === 'pot-hat';
      this.earRightPivot.position.set(-0.352, 0.468, 0.01);
      this.earLeftPivot.position.set(0.352, 0.468, 0.01);
      this.earBaseRightX = hasCrownHat ? 0.04 : 0.02;
      this.earBaseLeftX = hasCrownHat ? 0.04 : 0.02;
      this.earBaseRightZ = hasCrownHat ? -0.18 : -0.1;
      this.earBaseLeftZ = hasCrownHat ? 0.18 : 0.1;
      this.earHatCleared = hasCrownHat;
    } else if (hat === 'none') {
      this.earRightPivot.position.set(-0.152, 0.655, -0.02);
      this.earLeftPivot.position.set(0.152, 0.655, -0.02);
      this.earBaseRightX = 0.04;
      this.earBaseLeftX = 0.07;
      this.earBaseRightZ = 0.16;
      this.earBaseLeftZ = -0.15;
      this.earHatCleared = false;
    } else if (hat === 'beret') {
      // Positioned smoothly behind the front-tilted beret cap so ears never graze it
      this.earRightPivot.position.set(-0.175, 0.64, -0.105);
      this.earLeftPivot.position.set(0.175, 0.64, -0.105);
      this.earBaseRightX = -0.16;
      this.earBaseLeftX = -0.13;
      this.earBaseRightZ = 0.24;
      this.earBaseLeftZ = -0.23;
      this.earHatCleared = false;
    } else {
      // Full-crown / wide-brimmed hats (straw-hat, pot-hat, etc.): sweep bunny ears cleanly out beneath brim!
      this.earRightPivot.position.set(-0.295, 0.455, -0.035);
      this.earLeftPivot.position.set(0.295, 0.455, -0.035);
      this.earBaseRightX = -0.14;
      this.earBaseLeftX = -0.12;
      this.earBaseRightZ = 1.48;
      this.earBaseLeftZ = -1.48;
      this.earHatCleared = true;
    }

    this.earRightPivot.rotation.set(this.earBaseRightX, 0, this.earBaseRightZ);
    this.earLeftPivot.rotation.set(this.earBaseLeftX, 0, this.earBaseLeftZ);
  }

  public setHoldingWorldWateringCan(holding: boolean) {
    if (this.holdingWorldWateringCan === holding) return;
    this.holdingWorldWateringCan = holding;
    if (holding) {
      this.fishingPose = 'none';
      this.rodBendTarget = 0;
      this.rodBendCurrent = 0;
    }
    this.applyOutfit(this.outfit);
  }

  public setEquippedTool(toolId: ToolId | null) {
    if (this.equippedToolId === toolId) return;
    this.equippedToolId = toolId;
    if (toolId !== null) {
      this.holdingWorldWateringCan = false;
    }
    if (toolId !== 'tool_rod_wood') {
      this.fishingPose = 'none';
      this.rodBendTarget = 0;
      this.rodBendCurrent = 0;
      if (this.caughtKind === 'fish' && !this.caughtIsShowcase) {
        this.setCaughtCritter(null, null);
      }
    }
    if (
      toolId !== 'tool_net_wood' &&
      toolId !== 'tool_tongs_wood' &&
      (this.caughtKind === 'bug' || this.caughtKind === 'sea') &&
      !this.caughtIsShowcase
    ) {
      this.setCaughtCritter(null, null);
    }
    this.applyOutfit(this.outfit);
    if (
      this.activeToolGroup &&
      this.caughtKind &&
      (this.caughtIsShowcase ||
        ((this.caughtKind === 'fish' ||
          this.caughtKind === 'sea' ||
          this.caughtKind === 'crop') &&
          this.caughtCarryMode === 'hug'))
    ) {
      this.activeToolGroup.visible = false;
    }
  }

  public triggerSwing(kind: 'chop' | 'mine' | 'chop-mushroom') {
    this.swingKind = kind;
    this.swingDuration = kind === 'chop-mushroom' ? 0.5 : 0.62;
    this.swingElapsed = 0;
  }

  public triggerNetCatch() {
    this.swingKind = 'net-catch';
    this.swingDuration = 0.68;
    this.swingElapsed = 0;
  }

  public triggerTongsCatch() {
    this.swingKind = 'tongs-catch';
    this.swingDuration = 0.62;
    this.swingElapsed = 0;
  }

  public triggerFarmAction(kind: 'hoe' | 'water') {
    this.swingKind = kind;
    this.swingDuration = kind === 'hoe' ? 0.56 : 0.78;
    this.swingElapsed = 0;
  }

  public setFishingPose(
    pose: 'none' | 'cast' | 'wait' | 'pull' | 'caught',
    rodBend = 0,
  ) {
    if (this.fishingPose !== pose) {
      this.fishingPose = pose;
      this.fishingPoseElapsed = 0;
    }
    this.rodBendTarget = rodBend;
    if (this.rodRig) {
      this.rodRig.setIdleLineVisible(pose === 'none');
    }
  }

  public setCaughtCritter(
    kind: 'fish' | 'bug' | 'sea' | 'dish' | 'crop' | 'mushroom' | 'fossil' | null,
    critterId: string | null,
    carryMode: CatchCarryMode = 'hand',
    isShowcase = false,
    mutation: CropMutationVariant = 'normal',
  ) {
    if (
      this.caughtKind === kind &&
      this.caughtFishId === critterId &&
      this.caughtCarryMode === carryMode &&
      this.caughtIsShowcase === isShowcase &&
      this.caughtMutation === mutation
    ) {
      return;
    }
    this.caughtKind = kind;
    this.caughtFishId = critterId;
    this.caughtCarryMode = carryMode;
    this.caughtMutation = mutation;
    this.caughtIsShowcase = Boolean(kind && critterId && isShowcase);
    disposeGroupChildren(this.caughtFishAnchor);

    if (kind && critterId) {
      const mesh =
        kind === 'dish'
          ? critterId.startsWith('soup_')
            ? buildMushroomSoup3DMesh(critterId)
            : buildDish3DMesh(critterId)
          : kind === 'bug'
            ? buildBugStaticMesh(critterId)
            : kind === 'sea'
              ? buildSeaStaticMesh(critterId)
              : kind === 'mushroom'
                ? buildMushroom3DMesh(critterId)
                : kind === 'fossil'
                  ? buildFossilHold3DMesh(critterId)
                  : kind === 'crop'
                    ? buildCropHold3DMesh(critterId, mutation)
                    : buildFish3DMesh(critterId);

      if (kind === 'dish') {
        mesh.rotation.set(0.14, 0.25, 0);
        mesh.scale.multiplyScalar(1.22);
        this.caughtFishAnchor.position.set(0, 0.29, 0.48);
      } else if (kind === 'bug') {
        mesh.rotation.set(0.28, -Math.PI * 0.18, 0);
        mesh.scale.multiplyScalar(1.25);
        this.caughtFishAnchor.position.set(0, 0.34, 0.42);
      } else if (kind === 'sea') {
        if (carryMode === 'hug') {
          const isGiantWhale =
            critterId === 'sea_blue_whale' || critterId === 'sea_sperm_whale';
          const isWhaleShark = critterId === 'sea_whale_shark';
          mesh.rotation.set(0.05, Math.PI * 0.44, 0.06);
          if (isGiantWhale) {
            mesh.scale.multiplyScalar(1.85);
            this.caughtFishAnchor.position.set(0, 0.35, 0.56);
          } else if (isWhaleShark) {
            mesh.scale.multiplyScalar(1.52);
            this.caughtFishAnchor.position.set(0, 0.32, 0.48);
          } else if (critterId === 'sea_dolphin_ocean') {
            mesh.scale.multiplyScalar(1.22);
            this.caughtFishAnchor.position.set(0, 0.28, 0.4);
          } else {
            mesh.scale.multiplyScalar(1.0);
            this.caughtFishAnchor.position.set(0, 0.25, 0.35);
          }
        } else {
          mesh.rotation.set(0.18, 0.25, 0.08);
          mesh.scale.multiplyScalar(1.22);
          this.caughtFishAnchor.position.set(0, 0.31, 0.44);
        }
      } else if (kind === 'mushroom') {
        mesh.rotation.set(0.14, 0.22, 0);
        mesh.scale.multiplyScalar(1.36);
        this.caughtFishAnchor.position.set(0, 0.31, 0.44);
      } else if (kind === 'fossil') {
        mesh.rotation.set(0.22, 0.28, 0.08);
        mesh.scale.multiplyScalar(1.38);
        this.caughtFishAnchor.position.set(0, 0.31, 0.44);
      } else if (kind === 'crop') {
        if (carryMode === 'hug') {
          mesh.rotation.set(0.08, 0.18, 0);
          mesh.scale.multiplyScalar(1.32);
          this.caughtFishAnchor.position.set(0, 0.22, 0.36);
        } else {
          mesh.rotation.set(0.12, 0.24, 0);
          mesh.scale.multiplyScalar(1.18);
          this.caughtFishAnchor.position.set(0, 0.30, 0.42);
        }
      } else if (carryMode === 'hug') {
        // Huge aquatic catch (e.g., Pink Dolphin): stow tool & hug against chest
        mesh.rotation.set(0.06, Math.PI * 0.44, 0.08);
        mesh.scale.multiplyScalar(0.92);
        this.caughtFishAnchor.position.set(0, 0.25, 0.34);
      } else {
        mesh.rotation.set(0, Math.PI * 0.5, 0.14);
        mesh.scale.multiplyScalar(1.18);
        this.caughtFishAnchor.position.set(0, 0.31, 0.44);
      }

      if (this.activeToolGroup) {
        this.activeToolGroup.visible = !(
          isShowcase ||
          kind === 'dish' ||
          ((kind === 'fish' || kind === 'sea' || kind === 'crop') && carryMode === 'hug')
        );
      }
      this.caughtFishAnchor.add(mesh);
      this.caughtFishAnchor.visible = true;
    } else {
      if (this.activeToolGroup) {
        this.activeToolGroup.visible = true;
      }
      this.caughtFishAnchor.visible = false;
    }
  }

  public setCaughtFish(
    fishId: string | null,
    carryMode: CatchCarryMode = 'hand',
  ) {
    this.setCaughtCritter(fishId ? 'fish' : null, fishId, carryMode);
  }

  public setCaughtBug(bugId: string | null) {
    this.setCaughtCritter(bugId ? 'bug' : null, bugId, 'hand');
  }

  public setCaughtSea(
    seaId: string | null,
    carryMode: CatchCarryMode = 'hand',
  ) {
    this.setCaughtCritter(seaId ? 'sea' : null, seaId, carryMode);
  }

  public getRodTipWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    if (this.rodRig) {
      this.rodRig.tipAnchor.getWorldPosition(out);
      return out;
    }
    this.handAnchorRight.getWorldPosition(out);
    return out;
  }

  public setAction(action: ActionType) {
    if (this.currentAction === action) return;
    this.currentAction = action;
    if (action === 'jump') {
      this.jumpPhase = 0;
    }
  }

  public getAction(): ActionType {
    return this.currentAction;
  }

  public isSkateActive(): boolean {
    return this.mountVisibleCurrent && this.outfit.mount === 'roller-skates';
  }

  public isDragonMountActive(): boolean {
    return this.mountVisibleCurrent && this.outfit.mount === 'dragon-poke';
  }

  public setRidingSpringHorse(active: boolean) {
    this.ridingSpringHorse = active;
  }

  public setHideSeatShadow(hide: boolean) {
    this.hideSeatShadow = hide;
  }

  public getMountSpeedMultiplier(): number {
    if (this.isDragonMountActive()) return 1.85;
    return this.isSkateActive() ? 1.48 : 1.0;
  }

  public update(
    delta: number,
    elapsed: number,
    moveSpeedNormalized = 0,
    lookYaw = 0,
    airHeight = 0,
    isAirborne = false,
    isClimbing = false,
    climbPhase = 0,
    forceSit = false,
    isSneaking = false,
    housePose: 'sit' | 'sleep' | 'bath' | null = null,
    isLaborLocked = false,
    bankingRoll = 0,
    isDiving = false,
  ) {
    const dt = Math.min(delta, 0.05);
    this.fishingPoseElapsed += dt;

    const hasMount = (this.outfit.mount ?? 'none') !== 'none';
    const isDragonMount = this.outfit.mount === 'dragon-poke';
    const isEmoteAction =
      !isAirborne &&
      (this.currentAction === 'wave' ||
        this.currentAction === 'sit' ||
        this.currentAction === 'cheer' ||
        this.currentAction === 'jump');
    const mountSuppressed =
      isClimbing ||
      isDiving ||
      forceSit ||
      housePose !== null ||
      this.swingKind !== null ||
      isLaborLocked ||
      this.fishingPose !== 'none' ||
      (this.caughtKind !== null && !this.caughtIsShowcase) ||
      isEmoteAction;
    const showMount = hasMount && !mountSuppressed;
    const dragonActiveNow = showMount && isDragonMount;
    this.diveGearGroup.visible = isDiving && !dragonActiveNow;

    const effectiveAction: ActionType =
      isAirborne && !dragonActiveNow
        ? 'jump'
        : forceSit || housePose === 'sit'
          ? 'sit'
          : moveSpeedNormalized > 0.62
            ? 'run'
            : moveSpeedNormalized > 0.04
              ? 'walk'
              : this.currentAction;

    this.mountVisibleCurrent = showMount;
    this.mountRightGroup.visible = showMount && this.outfit.mount === 'roller-skates';
    this.mountLeftGroup.visible = showMount && this.outfit.mount === 'roller-skates';
    this.dragonMountGroup.visible = dragonActiveNow;
    const targetMountLift =
      showMount && this.outfit.mount === 'roller-skates' ? 0.113 : 0;

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (!this.isBlinking) {
        this.isBlinking = true;
        this.blinkTimer = 0.13;
      } else {
        this.isBlinking = false;
        this.blinkTimer = 2.4 + Math.random() * 2.5;
      }
    }

    const holdingTool = this.equippedToolId !== null || this.holdingWorldWateringCan;
    const holdingUmbrella =
      !holdingTool &&
      (this.outfit.prop === 'leaf-umbrella' ||
        this.outfit.prop === 'pastel-parasol');
    const holdingStick =
      !holdingTool &&
      (this.outfit.prop === 'wooden-stick' ||
        this.outfit.prop === 'star-lantern');

    let pelvisY = 0.36;
    let pelvisZ = 0;
    let pelvisPitch = 0;
    let torsoPitch = 0;
    let torsoYaw = 0;
    let torsoRoll = 0;
    let headPitch = 0;
    let headYaw = THREE.MathUtils.clamp(lookYaw * 0.25, -0.35, 0.35);
    let headRoll = 0;
    let legRX = 0;
    let legLX = 0;

    // Character's Right Arm (-X side): negative Z rotates outward (-X); negative X rotates forward (+Z)
    let armCharRightX = 0;
    let armCharRightZ = -0.34;

    // Character's Left Arm (+X side): positive Z rotates outward (+X); negative X rotates forward (+Z)
    let armCharLeftX = 0;
    let armCharLeftZ = 0.34;

    let tailYaw = 0;
    let tailPitch = 0;
    let squashX = 1;
    let squashY = 1;
    let isHappyEyes = false;
    let isSmiling = false;

    if (this.swingKind) {
      this.swingElapsed += dt;
      if (this.swingElapsed >= this.swingDuration) {
        this.swingKind = null;
        this.swingElapsed = 0;
      }
    }

    const holdingRod = !this.holdingWorldWateringCan && this.equippedToolId === 'tool_rod_wood';
    const holdingNet = !this.holdingWorldWateringCan && this.equippedToolId === 'tool_net_wood';
    const holdingTongs = !this.holdingWorldWateringCan && this.equippedToolId === 'tool_tongs_wood';
    const holdingWaterCan = this.holdingWorldWateringCan;

    if (housePose === 'sleep') {
      const breath = Math.sin(elapsed * 1.45);
      pelvisY = 0.14 + breath * 0.008;
      pelvisPitch = 0;
      torsoPitch = 0.04;
      legRX = 0.05;
      legLX = 0.05;
      armCharRightX = 0.06;
      armCharLeftX = 0.06;
      armCharRightZ = -0.26;
      armCharLeftZ = 0.26;
      headPitch = 0.14 + breath * 0.025;
      headYaw = 0;
      isHappyEyes = true;
      isSmiling = true;
    } else if (housePose === 'bath') {
      const breath = Math.sin(elapsed * 2.0);
      pelvisY = 0.11 + breath * 0.008;
      pelvisPitch = -0.14;
      torsoPitch = -0.06;
      legRX = -1.42;
      legLX = -1.42;
      armCharRightX = -0.22;
      armCharLeftX = -0.22;
      armCharRightZ = -0.45;
      armCharLeftZ = 0.45;
      headPitch = -0.05 + breath * 0.03;
      tailPitch = 0.2;
      isHappyEyes = true;
      isSmiling = true;
    } else if (isClimbing) {
      const climbOsc = Math.sin(climbPhase * 12);
      pelvisY = 0.37 + Math.abs(climbOsc) * 0.035;
      pelvisPitch = -0.04;
      torsoPitch = -0.04;
      torsoRoll = climbOsc * 0.09;
      headPitch = -0.16;
      armCharRightX = -1.72 + climbOsc * 0.68;
      armCharRightZ = -0.24;
      armCharLeftX = -1.72 - climbOsc * 0.68;
      armCharLeftZ = 0.24;
      legRX = -0.62 - climbOsc * 0.56;
      legLX = -0.62 + climbOsc * 0.56;
      tailYaw = Math.sin(elapsed * 5.5) * 0.18;
    } else if (dragonActiveNow) {
      // Bareback dragon-rider pose: seated directly on the dragon's back, leaning forward hugging/holding neck!
      const flying = isAirborne;
      const breath = Math.sin(elapsed * 2.6);
      const wingFollowBob = flying
        ? -Math.sin(elapsed * (6.6 + moveSpeedNormalized * 2.2)) * 0.058 * 1.38
        : moveSpeedNormalized > 0.04
          ? Math.abs(Math.cos(elapsed * (6.0 + moveSpeedNormalized * 3.8))) * 0.044 * 1.38
          : breath * 0.015 * 1.38;
      pelvisY = 2.04 + wingFollowBob;
      pelvisZ = -0.19;
      pelvisPitch = 0.13 + (flying ? 0.08 * moveSpeedNormalized : 0);
      torsoPitch = 0.36 + (flying ? 0.1 * moveSpeedNormalized : 0);
      torsoRoll = -bankingRoll * 0.55;
      headPitch = -0.22;
      headRoll = -bankingRoll * 0.25;
      legRX = -0.78;
      legLX = -0.78;
      armCharRightX = -1.62;
      armCharLeftX = -1.62;
      armCharRightZ = -0.1;
      armCharLeftZ = 0.1;
      tailPitch = 0.34;
      tailYaw = Math.sin(elapsed * 5.2) * 0.22;
      isSmiling = flying || moveSpeedNormalized > 0.5;
    } else if (isDiving) {
      if (moveSpeedNormalized > 0.05) {
        const swimOsc = Math.sin(elapsed * 8.5);
        const kickOsc = Math.sin(elapsed * 13.5);
        pelvisY = 0.36 + Math.sin(elapsed * 4.2) * 0.025;
        pelvisPitch = 0.08;
        torsoPitch = 0.14;
        torsoRoll = swimOsc * 0.09;
        headPitch = holdingTongs ? -0.34 : -0.58;
        if (holdingTongs) {
          armCharRightX = -1.08 + swimOsc * 0.05;
          armCharLeftX = -1.08 + swimOsc * 0.05;
          armCharRightZ = 0.38;
          armCharLeftZ = -0.38;
        } else {
          armCharRightX = -1.75 + swimOsc * 0.85;
          armCharLeftX = -1.75 - swimOsc * 0.85;
          armCharRightZ = -0.28;
          armCharLeftZ = 0.28;
        }
        legRX = 0.25 + kickOsc * 0.55;
        legLX = 0.25 - kickOsc * 0.55;
        tailYaw = Math.sin(elapsed * 12) * 0.38;
        isSmiling = true;
      } else {
        pelvisY = 0.36 + Math.sin(elapsed * 2.4) * 0.045;
        headPitch = -0.18 + Math.sin(elapsed * 2.1) * 0.04;
        if (holdingTongs) {
          armCharRightX = -1.05;
          armCharLeftX = -1.05;
          armCharRightZ = 0.36;
          armCharLeftZ = -0.36;
        } else {
          armCharRightX = -0.55 + Math.sin(elapsed * 3.0) * 0.28;
          armCharLeftX = -0.55 + Math.sin(elapsed * 3.0) * 0.28;
          armCharRightZ = -0.52 - Math.cos(elapsed * 3.0) * 0.2;
          armCharLeftZ = 0.52 + Math.cos(elapsed * 3.0) * 0.2;
        }
        legRX = Math.sin(elapsed * 5.2) * 0.32;
        legLX = -Math.sin(elapsed * 5.2) * 0.32;
        tailYaw = Math.sin(elapsed * 4.2) * 0.22;
      }
    } else if (isSneaking && effectiveAction === 'walk') {
      // Super-slow careful bug-catching tiptoe creep!
      const creepFreq = 4.6 + moveSpeedNormalized * 3.8;
      const s = Math.sin(elapsed * creepFreq);
      const bounce = Math.abs(Math.cos(elapsed * creepFreq));
      pelvisY = 0.30 + bounce * 0.025;
      pelvisPitch = 0.08;
      torsoPitch = 0.18;
      torsoRoll = s * 0.04;
      headPitch = -0.1;
      legRX = s * 0.42;
      legLX = -s * 0.42;
      armCharLeftX = -0.28 - s * 0.14;
      armCharLeftZ = 0.42;
      armCharRightX = -1.16;
      armCharRightZ = -0.22;
      tailYaw = Math.sin(elapsed * 4.5) * 0.12;
      squashY = 0.94 + bounce * 0.02;
      squashX = 1.03;
    } else if (effectiveAction === 'idle') {
      const breath = Math.sin(elapsed * 2.4);
      pelvisY = 0.36 + breath * 0.012;
      squashY = 1 + breath * 0.016;
      squashX = 1 - breath * 0.008;
      armCharRightZ = -0.32 - breath * 0.025;
      armCharLeftZ = 0.32 + breath * 0.025;
      headPitch = breath * 0.03;
      tailYaw = Math.sin(elapsed * 5.2) * 0.25;
    } else if (effectiveAction === 'walk') {
      if (showMount && this.outfit.mount === 'roller-skates') {
        const freq = 6.8;
        const s = Math.sin(elapsed * freq);
        const glide = Math.abs(Math.cos(elapsed * freq));
        pelvisY = 0.36 + glide * 0.02;
        torsoPitch = 0.09;
        torsoRoll = s * 0.065;
        legRX = s * 0.48;
        legLX = -s * 0.48;
        armCharRightX = -s * 0.38;
        armCharLeftX = s * 0.42;
        armCharRightZ = -0.4;
        armCharLeftZ = 0.4;
        headRoll = -s * 0.03;
        tailYaw = Math.sin(elapsed * 8.5) * 0.28;
        squashY = 0.99 + glide * 0.025;
        squashX = 1.005 - glide * 0.012;
      } else {
        const freq = 8.5;
        const s = Math.sin(elapsed * freq);
        const bounce = Math.abs(Math.cos(elapsed * freq));
        pelvisY = 0.36 + bounce * 0.055;
        torsoPitch = 0.07;
        torsoRoll = s * 0.055;
        legRX = s * 0.62;
        legLX = -s * 0.62;
        armCharRightX = -s * 0.48;
        armCharLeftX = s * 0.52;
        armCharRightZ = -0.35;
        armCharLeftZ = 0.35;
        headRoll = -s * 0.035;
        tailYaw = Math.sin(elapsed * 10) * 0.32;
        squashY = 0.975 + bounce * 0.05;
        squashX = 1.015 - bounce * 0.025;
      }
    } else if (effectiveAction === 'run') {
      if (showMount && this.outfit.mount === 'roller-skates') {
        const freq = 9.2;
        const s = Math.sin(elapsed * freq);
        const glide = Math.abs(Math.cos(elapsed * freq));
        pelvisY = 0.355 + glide * 0.03;
        torsoPitch = 0.18;
        torsoRoll = s * 0.085;
        headPitch = -0.1;
        legRX = s * 0.66;
        legLX = -s * 0.66;
        armCharRightX = -s * 0.62;
        armCharLeftX = s * 0.68;
        armCharRightZ = -0.5;
        armCharLeftZ = 0.5;
        tailYaw = Math.sin(elapsed * 12) * 0.38;
        squashY = 0.98 + glide * 0.03;
        squashX = 1.01 - glide * 0.015;
        isSmiling = true;
      } else {
        const freq = 13.5;
        const s = Math.sin(elapsed * freq);
        const bounce = Math.abs(Math.cos(elapsed * freq));
        pelvisY = 0.35 + bounce * 0.105;
        torsoPitch = 0.2;
        torsoRoll = s * 0.08;
        headPitch = -0.12;
        legRX = s * 0.92;
        legLX = -s * 0.92;
        armCharRightX = -s * 0.72;
        armCharLeftX = s * 0.82;
        armCharRightZ = -0.48;
        armCharLeftZ = 0.48;
        tailYaw = Math.sin(elapsed * 15) * 0.42;
        squashY = 0.955 + bounce * 0.08;
        squashX = 1.025 - bounce * 0.035;
        isSmiling = true;
      }
    } else if (effectiveAction === 'jump') {
      if (isAirborne) {
        // Real world-space jump pose (root.position.y handles vertical arc)
        pelvisY = 0.36;
        squashY = 1.05;
        squashX = 0.96;
        armCharRightZ = -1.08;
        armCharLeftZ = 1.12;
        armCharRightX = -0.35;
        armCharLeftX = -0.35;
        legRX = -0.38;
        legLX = 0.38;
        headPitch = -0.08;
        isSmiling = true;
      } else {
        this.jumpPhase = (this.jumpPhase + dt * 1.45) % 1;
        const p = this.jumpPhase;
        if (p < 0.18) {
          const t = p / 0.18;
          pelvisY = 0.36 - Math.sin(t * Math.PI) * 0.08;
          squashY = 1 - Math.sin(t * Math.PI) * 0.16;
          squashX = 1 + Math.sin(t * Math.PI) * 0.11;
          armCharRightX = 0.32;
          armCharLeftX = 0.32;
        } else if (p < 0.82) {
          const airT = (p - 0.18) / 0.64;
          const arc = Math.sin(airT * Math.PI);
          pelvisY = 0.36 + arc * 0.62;
          squashY = 1 + (1 - Math.abs(airT - 0.5) * 2) * 0.09;
          squashX = 1 - (1 - Math.abs(airT - 0.5) * 2) * 0.05;
          armCharRightZ = -1.05;
          armCharLeftZ = 1.12;
          armCharRightX = -0.35;
          armCharLeftX = -0.35;
          legRX = -0.35 * arc;
          legLX = 0.35 * arc;
          headPitch = -0.08 * arc;
          isSmiling = true;
        } else {
          const landT = (p - 0.82) / 0.18;
          const impact = Math.sin(landT * Math.PI);
          pelvisY = 0.36 - impact * 0.07;
          squashY = 1 - impact * 0.15;
          squashX = 1 + impact * 0.11;
          armCharRightZ = -0.42;
          armCharLeftZ = 0.42;
        }
      }
      tailYaw = Math.sin(elapsed * 12) * 0.35;
    } else if (effectiveAction === 'wave') {
      const waveOsc = Math.sin(elapsed * 8.5);
      const bob = Math.sin(elapsed * 4.25) * 0.025;
      pelvisY = 0.36 + bob;
      torsoRoll = 0.05;
      headRoll = -0.07;
      // Character's LEFT hand (+X side) waves cheerfully while RIGHT hand stays free to hold items!
      armCharLeftZ = 2.45 + waveOsc * 0.32;
      armCharLeftX = -0.18;
      armCharRightZ = -0.36;
      tailYaw = Math.sin(elapsed * 9) * 0.45;
      isHappyEyes = true;
      isSmiling = true;
    } else if (effectiveAction === 'sit') {
      const breath = Math.sin(elapsed * 2.0);
      if (this.ridingSpringHorse) {
        pelvisY = 0.2;
        pelvisPitch = 0.06;
        torsoPitch = 0.12;
        legRX = -0.78;
        legLX = -0.78;
        armCharRightX = -0.96;
        armCharLeftX = -0.96;
        armCharRightZ = -0.14;
        armCharLeftZ = 0.14;
        headPitch = 0.02 + breath * 0.03;
        tailPitch = 0.22;
        tailYaw = Math.sin(elapsed * 4.5) * 0.22;
        isSmiling = true;
      } else {
        pelvisY = 0.21 + breath * 0.008;
        pelvisPitch = -0.12;
        torsoPitch = 0.08;
        legRX = -1.25;
        legLX = -1.25;
        armCharRightX = -0.35;
        armCharLeftX = -0.35;
        armCharRightZ = -0.32;
        armCharLeftZ = 0.32;
        headPitch = 0.08 + breath * 0.04;
        tailPitch = 0.25;
        tailYaw = Math.sin(elapsed * 3.5) * 0.18;
      }
    } else if (effectiveAction === 'cheer') {
      const bounce = Math.abs(Math.sin(elapsed * 7.2));
      const sway = Math.sin(elapsed * 7.2);
      pelvisY = 0.36 + bounce * 0.09;
      squashY = 0.96 + bounce * 0.07;
      squashX = 1.03 - bounce * 0.03;
      torsoRoll = sway * 0.06;
      headPitch = -0.1;
      headRoll = -sway * 0.08;
      armCharRightZ = -2.25 - Math.sin(elapsed * 11) * 0.24;
      armCharLeftZ = 2.25 + Math.sin(elapsed * 11) * 0.24;
      armCharRightX = -0.25;
      armCharLeftX = -0.25;
      tailYaw = Math.sin(elapsed * 11) * 0.48;
      isHappyEyes = true;
      isSmiling = true;
    }

    // Proper natural arm pose & swing animation when holding Tool, Umbrella or Stick
    let toolTargetRotX = holdingRod
      ? Math.PI * 0.28
      : holdingNet
        ? -0.18
        : holdingTongs
          ? isDiving
            ? 0.06
            : 0.12
          : holdingWaterCan
            ? 0.08
            : Math.PI * 0.42;
    let toolTargetRotY = holdingRod
      ? -0.14
      : holdingNet
        ? 0.06
        : holdingTongs
          ? 0
          : holdingWaterCan
            ? 0.06
            : 0.16;
    let toolTargetRotZ = holdingRod
      ? 0.68
      : holdingNet
        ? 0.24
        : holdingTongs
          ? 0
          : holdingWaterCan
            ? 0.08
            : -0.1;

    if (this.fishingPose !== 'none' && holdingRod && !isClimbing) {
      if (this.fishingPose === 'cast') {
        const p = THREE.MathUtils.clamp(this.fishingPoseElapsed / 0.48, 0, 1);
        if (p < 0.38) {
          const t = p / 0.38;
          armCharRightX = THREE.MathUtils.lerp(-0.58, -1.95, t);
          armCharRightZ = -0.34;
          torsoPitch = -0.16 * t;
          toolTargetRotX = THREE.MathUtils.lerp(Math.PI * 0.28, 0.05, t);
          toolTargetRotY = THREE.MathUtils.lerp(-0.14, 0, t);
          toolTargetRotZ = THREE.MathUtils.lerp(0.68, 0.32, t);
        } else {
          const t = (p - 0.38) / 0.62;
          const snap = 1 - Math.pow(1 - t, 3);
          armCharRightX = THREE.MathUtils.lerp(-1.95, -0.6, snap);
          armCharRightZ = -0.32;
          torsoPitch = THREE.MathUtils.lerp(-0.16, 0.14, snap);
          toolTargetRotX = THREE.MathUtils.lerp(0.05, Math.PI * 0.32, snap);
          toolTargetRotY = 0;
          toolTargetRotZ = 0.36;
        }
      } else if (this.fishingPose === 'wait') {
        const sway = Math.sin(elapsed * 2.1) * 0.025;
        pelvisY = 0.36 + sway * 0.35;
        armCharRightX = -0.62 + sway;
        armCharRightZ = -0.32;
        armCharLeftX = -0.22;
        armCharLeftZ = 0.3;
        torsoPitch = 0.05;
        toolTargetRotX = Math.PI * 0.28;
        toolTargetRotY = -0.06;
        toolTargetRotZ = 0.36;
      } else if (this.fishingPose === 'pull') {
        // Dramatic lean-back pulling stance while fish fights on the line!
        const tug = Math.sin(elapsed * 16) * 0.045;
        pelvisY = 0.32;
        pelvisPitch = -0.15;
        torsoPitch = -0.30 + tug * 0.6;
        torsoRoll = Math.sin(elapsed * 11) * 0.045;
        headPitch = 0.14;
        legRX = -0.28;
        legLX = 0.24;
        armCharRightX = -1.16 + tug;
        armCharRightZ = -0.22;
        armCharLeftX = -0.98 + tug * 0.8;
        armCharLeftZ = 0.24;
        toolTargetRotX = Math.PI * 0.14 + tug * 1.4;
        toolTargetRotY = 0.0;
        toolTargetRotZ = 0.28;
        squashY = 0.96;
        squashX = 1.03;
        isSmiling = true;
      } else if (this.fishingPose === 'caught') {
        const bounce = Math.abs(Math.sin(elapsed * 5.2));
        pelvisY = 0.36 + bounce * 0.05;
        if (this.caughtCarryMode === 'hug') {
          torsoPitch = -0.09;
          headPitch = -0.04;
          armCharRightX = -1.16;
          armCharRightZ = 0.24;
          armCharLeftX = -1.16;
          armCharLeftZ = -0.24;
        } else {
          torsoPitch = -0.05;
          headPitch = -0.06;
          armCharRightX = -1.36;
          armCharRightZ = -0.15;
          armCharLeftX = -1.36;
          armCharLeftZ = 0.15;
        }
        toolTargetRotX = 0.26;
        toolTargetRotY = -0.12;
        toolTargetRotZ = 0.85;
        tailYaw = Math.sin(elapsed * 11) * 0.45;
        isHappyEyes = true;
        isSmiling = true;
      }
    } else if (this.caughtKind !== null && !this.swingKind && !isClimbing) {
      if (!this.caughtIsShowcase) {
        const bounce = Math.abs(Math.sin(elapsed * 5.2));
        pelvisY = 0.36 + bounce * 0.05;
        torsoPitch = -0.05;
        headPitch = -0.06;
        tailYaw = Math.sin(elapsed * 11) * 0.45;
        isHappyEyes = true;
        isSmiling = true;
      }
      if (
        (this.caughtKind === 'fish' ||
          this.caughtKind === 'sea' ||
          this.caughtKind === 'crop') &&
        this.caughtCarryMode === 'hug'
      ) {
        armCharRightX = -1.16;
        armCharRightZ = 0.24;
        armCharLeftX = -1.16;
        armCharLeftZ = -0.24;
      } else if (this.caughtKind === 'dish' || this.caughtKind === 'crop') {
        armCharRightX = -1.24;
        armCharRightZ = -0.18;
        armCharLeftX = -1.24;
        armCharLeftZ = 0.18;
      } else {
        armCharRightX = -1.34;
        armCharRightZ = -0.15;
        armCharLeftX = -1.34;
        armCharLeftZ = 0.15;
      }
      toolTargetRotX = -0.25;
      toolTargetRotY = 0.08;
      toolTargetRotZ = 0.62;
    } else if (this.swingKind && !isClimbing) {
      const p = THREE.MathUtils.clamp(this.swingElapsed / this.swingDuration, 0, 1);
      if (this.swingKind === 'net-catch') {
        // Wind-up -> cute butt-stick-out ground slam ("nhổng mông cute") -> smooth shoulder recovery
        if (p < 0.26) {
          const t = p / 0.26;
          const ease = t * t;
          pelvisY = THREE.MathUtils.lerp(0.36, 0.33, ease);
          pelvisPitch = 0.12 * ease;
          torsoPitch = -0.1 * ease;
          armCharRightX = THREE.MathUtils.lerp(-1.16, -2.05, ease);
          armCharRightZ = THREE.MathUtils.lerp(-0.22, -0.35, ease);
          armCharLeftX = 0.2 * ease;
          armCharLeftZ = 0.45;
          toolTargetRotX = THREE.MathUtils.lerp(-0.18, -0.08, ease);
          toolTargetRotY = 0.05;
          toolTargetRotZ = THREE.MathUtils.lerp(0.24, 0.2, ease);
        } else if (p < 0.68) {
          const t = (p - 0.26) / 0.42;
          const slam = Math.min(1, t * 2.1);
          const settle = 1 - Math.pow(1 - slam, 3);
          pelvisY = THREE.MathUtils.lerp(0.33, 0.27, settle);
          pelvisPitch = THREE.MathUtils.lerp(0.12, 0.44, settle);
          torsoPitch = THREE.MathUtils.lerp(-0.1, 0.52, settle);
          headPitch = THREE.MathUtils.lerp(0, -0.4, settle);
          tailPitch = THREE.MathUtils.lerp(0, -0.58, settle);
          legRX = -0.36 * settle;
          legLX = -0.36 * settle;
          armCharRightX = THREE.MathUtils.lerp(-2.05, -1.24, settle);
          armCharRightZ = THREE.MathUtils.lerp(-0.35, -0.26, settle);
          armCharLeftX = THREE.MathUtils.lerp(0.2, 0.62, settle);
          armCharLeftZ = 0.56;
          toolTargetRotX = THREE.MathUtils.lerp(-0.08, Math.PI * 0.46, settle);
          toolTargetRotY = 0.0;
          toolTargetRotZ = THREE.MathUtils.lerp(0.2, 0.08, settle);
          squashY = 0.92;
          squashX = 1.05;
          isSmiling = true;
        } else {
          const t = (p - 0.68) / 0.32;
          pelvisY = THREE.MathUtils.lerp(0.27, 0.36, t);
          pelvisPitch = THREE.MathUtils.lerp(0.44, 0, t);
          torsoPitch = THREE.MathUtils.lerp(0.52, 0, t);
          headPitch = THREE.MathUtils.lerp(-0.4, 0, t);
          tailPitch = THREE.MathUtils.lerp(-0.58, 0, t);
          legRX = THREE.MathUtils.lerp(-0.36, 0, t);
          legLX = THREE.MathUtils.lerp(-0.36, 0, t);
          armCharRightX = THREE.MathUtils.lerp(-1.24, -1.16, t);
          armCharRightZ = THREE.MathUtils.lerp(-0.26, -0.22, t);
          armCharLeftX = THREE.MathUtils.lerp(0.62, 0, t);
          armCharLeftZ = THREE.MathUtils.lerp(0.56, 0.34, t);
          toolTargetRotX = THREE.MathUtils.lerp(Math.PI * 0.46, -0.18, t);
          toolTargetRotY = THREE.MathUtils.lerp(0, 0.06, t);
          toolTargetRotZ = THREE.MathUtils.lerp(0.08, 0.24, t);
        }
      } else if (this.swingKind === 'tongs-catch') {
        // Two-handed scissor-tongs: spread wide on wind-up -> lunge forward & SNAP jaws shut -> smooth reset
        if (p < 0.32) {
          const t = p / 0.32;
          const ease = t * t;
          pelvisY = THREE.MathUtils.lerp(0.36, 0.33, ease);
          torsoPitch = -0.1 * ease;
          armCharRightX = THREE.MathUtils.lerp(-1.05, -0.84, ease);
          armCharLeftX = THREE.MathUtils.lerp(-1.05, -0.84, ease);
          armCharRightZ = THREE.MathUtils.lerp(0.36, 0.08, ease);
          armCharLeftZ = THREE.MathUtils.lerp(-0.36, -0.08, ease);
          toolTargetRotX = THREE.MathUtils.lerp(0.12, -0.08, ease);
          this.tongsRig?.setOpenAmount(THREE.MathUtils.lerp(0.28, 0.98, ease));
        } else if (p < 0.68) {
          const t = (p - 0.32) / 0.36;
          const snap = Math.min(1, t * 2.6);
          const settle = 1 - Math.pow(1 - snap, 3);
          pelvisY = THREE.MathUtils.lerp(0.33, 0.28, settle);
          torsoPitch = THREE.MathUtils.lerp(-0.1, 0.36, settle);
          headPitch = 0.16 * settle;
          armCharRightX = THREE.MathUtils.lerp(-0.84, -1.26, settle);
          armCharLeftX = THREE.MathUtils.lerp(-0.84, -1.26, settle);
          armCharRightZ = THREE.MathUtils.lerp(0.08, 0.48, settle);
          armCharLeftZ = THREE.MathUtils.lerp(-0.08, -0.48, settle);
          toolTargetRotX = THREE.MathUtils.lerp(-0.08, 0.32, settle);
          this.tongsRig?.setOpenAmount(THREE.MathUtils.lerp(0.98, 0.02, settle));
          squashY = 0.93;
          squashX = 1.04;
          isSmiling = true;
        } else {
          const t = (p - 0.68) / 0.32;
          pelvisY = THREE.MathUtils.lerp(0.28, 0.36, t);
          torsoPitch = THREE.MathUtils.lerp(0.36, 0, t);
          headPitch = THREE.MathUtils.lerp(0.16, 0, t);
          armCharRightX = THREE.MathUtils.lerp(-1.26, -1.05, t);
          armCharLeftX = THREE.MathUtils.lerp(-1.26, -1.05, t);
          armCharRightZ = THREE.MathUtils.lerp(0.48, 0.36, t);
          armCharLeftZ = THREE.MathUtils.lerp(-0.48, -0.36, t);
          toolTargetRotX = THREE.MathUtils.lerp(0.32, 0.12, t);
          this.tongsRig?.setOpenAmount(THREE.MathUtils.lerp(0.02, 0.28, t));
        }
      } else if (this.swingKind === 'chop') {
        // Horizontal wood-chopping arc ("bổ ngang"), sweeping cleanly in front below head height
        if (p < 0.34) {
          const t = p / 0.34;
          const ease = t * t;
          armCharRightX = THREE.MathUtils.lerp(-0.42, -0.96, ease);
          armCharRightZ = THREE.MathUtils.lerp(-0.42, -1.42, ease);
          armCharLeftX = -0.25 * ease;
          armCharLeftZ = 0.44;
          torsoYaw = -0.38 * ease;
          torsoRoll = -0.06 * ease;
          pelvisY = 0.36 - 0.02 * ease;
          toolTargetRotY = THREE.MathUtils.lerp(0.16, 1.38, ease);
          toolTargetRotX = Math.PI * 0.48;
        } else if (p < 0.66) {
          const t = (p - 0.34) / 0.32;
          const snap = 1 - Math.pow(1 - t, 3);
          armCharRightX = THREE.MathUtils.lerp(-0.96, -1.16, snap);
          armCharRightZ = THREE.MathUtils.lerp(-1.42, 0.16, snap);
          armCharLeftX = -0.25 + 0.45 * snap;
          armCharLeftZ = 0.52;
          torsoYaw = THREE.MathUtils.lerp(-0.38, 0.44, snap);
          torsoPitch = 0.14 * snap;
          torsoRoll = 0.07 * snap;
          pelvisY = 0.34;
          squashY = 0.94;
          squashX = 1.04;
          toolTargetRotY = 1.48;
          toolTargetRotX = Math.PI * 0.5;
          isSmiling = true;
        } else {
          const t = (p - 0.66) / 0.34;
          armCharRightX = THREE.MathUtils.lerp(-1.16, -0.36, t);
          armCharRightZ = THREE.MathUtils.lerp(0.16, -0.38, t);
          armCharLeftX = THREE.MathUtils.lerp(0.2, 0, t);
          armCharLeftZ = THREE.MathUtils.lerp(0.52, 0.34, t);
          torsoYaw = THREE.MathUtils.lerp(0.44, 0, t);
          torsoPitch = THREE.MathUtils.lerp(0.14, 0, t);
          toolTargetRotY = THREE.MathUtils.lerp(1.48, 0.16, t);
        }
      } else if (this.swingKind === 'chop-mushroom') {
        // Gentle low horizontal-downward sweep near the ground to harvest mushrooms
        if (p < 0.32) {
          const t = p / 0.32;
          const ease = t * t;
          armCharRightX = THREE.MathUtils.lerp(-0.4, -0.72, ease);
          armCharRightZ = THREE.MathUtils.lerp(-0.38, -1.06, ease);
          armCharLeftX = -0.15 * ease;
          armCharLeftZ = 0.42;
          torsoYaw = -0.26 * ease;
          torsoPitch = 0.24 * ease;
          headPitch = 0.14 * ease;
          pelvisY = 0.36 - 0.03 * ease;
          toolTargetRotY = THREE.MathUtils.lerp(0.16, 1.18, ease);
          toolTargetRotX = THREE.MathUtils.lerp(Math.PI * 0.42, Math.PI * 0.56, ease);
        } else if (p < 0.66) {
          const t = (p - 0.32) / 0.34;
          const snap = 1 - Math.pow(1 - t, 3);
          armCharRightX = THREE.MathUtils.lerp(-0.72, -0.92, snap);
          armCharRightZ = THREE.MathUtils.lerp(-1.06, 0.08, snap);
          armCharLeftX = -0.15 + 0.3 * snap;
          armCharLeftZ = 0.46;
          torsoYaw = THREE.MathUtils.lerp(-0.26, 0.28, snap);
          torsoPitch = 0.28;
          headPitch = 0.18;
          pelvisY = 0.32;
          squashY = 0.94;
          squashX = 1.04;
          toolTargetRotY = 1.3;
          toolTargetRotX = Math.PI * 0.58;
          isSmiling = true;
        } else {
          const t = (p - 0.66) / 0.34;
          armCharRightX = THREE.MathUtils.lerp(-0.92, -0.36, t);
          armCharRightZ = THREE.MathUtils.lerp(0.08, -0.38, t);
          armCharLeftX = THREE.MathUtils.lerp(0.15, 0, t);
          armCharLeftZ = THREE.MathUtils.lerp(0.46, 0.34, t);
          torsoYaw = THREE.MathUtils.lerp(0.28, 0, t);
          torsoPitch = THREE.MathUtils.lerp(0.28, 0, t);
          headPitch = THREE.MathUtils.lerp(0.18, 0, t);
          toolTargetRotY = THREE.MathUtils.lerp(1.3, 0.16, t);
        }
      } else if (this.swingKind === 'hoe') {
        // Overhead raise -> crisp downward hoe dig into soil -> clean recovery
        if (p < 0.32) {
          const t = p / 0.32;
          const ease = t * t;
          armCharRightX = THREE.MathUtils.lerp(-0.4, -2.18, ease);
          armCharRightZ = THREE.MathUtils.lerp(-0.36, -0.44, ease);
          armCharLeftX = 0.25 * ease;
          armCharLeftZ = 0.45;
          torsoPitch = -0.12 * ease;
          headPitch = -0.08 * ease;
          pelvisY = 0.36 + 0.02 * ease;
          toolTargetRotX = Math.PI * 0.34;
        } else if (p < 0.68) {
          const t = (p - 0.32) / 0.36;
          const snap = 1 - Math.pow(1 - t, 3);
          armCharRightX = THREE.MathUtils.lerp(-2.18, -0.58, snap);
          armCharRightZ = THREE.MathUtils.lerp(-0.44, -0.32, snap);
          armCharLeftX = 0.25 - 0.45 * snap;
          armCharLeftZ = 0.48;
          torsoPitch = THREE.MathUtils.lerp(-0.12, 0.34, snap);
          headPitch = 0.08 * snap;
          pelvisY = 0.36 - 0.045 * snap;
          squashY = 0.93;
          squashX = 1.05;
          toolTargetRotX = Math.PI * 0.56;
          isSmiling = true;
        } else {
          const t = (p - 0.68) / 0.32;
          armCharRightX = THREE.MathUtils.lerp(-0.58, -0.36, t);
          armCharRightZ = -0.38;
          armCharLeftX = THREE.MathUtils.lerp(-0.2, 0, t);
          armCharLeftZ = THREE.MathUtils.lerp(0.48, 0.34, t);
          torsoPitch = THREE.MathUtils.lerp(0.34, 0, t);
          toolTargetRotX = THREE.MathUtils.lerp(Math.PI * 0.56, Math.PI * 0.42, t);
        }
      } else if (this.swingKind === 'water') {
        // Gentle forward lean + tilted watering-can sprinkle sweep!
        const envelope = Math.sin(p * Math.PI);
        const sprinkle = Math.sin(p * Math.PI * 3) * 0.14;
        pelvisY = 0.36 - envelope * 0.02;
        torsoPitch = envelope * 0.18;
        headPitch = envelope * 0.12;
        armCharRightX = THREE.MathUtils.lerp(-0.45, -1.04, envelope);
        armCharRightZ = -0.28 + sprinkle;
        armCharLeftX = -0.22 * envelope;
        armCharLeftZ = 0.4;
        toolTargetRotX = 0.08 + envelope * 0.58;
        toolTargetRotY = 0.06 + sprinkle * 0.5;
        toolTargetRotZ = 0.08;
        isSmiling = true;
      } else {
        // Overhead downward pickaxe strike ("bổ xuống")
        if (p < 0.36) {
          const t = p / 0.36;
          const ease = t * t;
          armCharRightX = THREE.MathUtils.lerp(-0.4, -2.22, ease);
          armCharRightZ = THREE.MathUtils.lerp(-0.38, -0.52, ease);
          armCharLeftX = 0.28 * ease;
          armCharLeftZ = 0.48;
          torsoPitch = -0.14 * ease;
          headPitch = -0.1 * ease;
          pelvisY = 0.36 + 0.025 * ease;
          toolTargetRotX = Math.PI * 0.36;
          toolTargetRotY = 0.06;
          toolTargetRotZ = -0.06;
        } else if (p < 0.68) {
          const t = (p - 0.36) / 0.32;
          const snap = 1 - Math.pow(1 - t, 3);
          armCharRightX = THREE.MathUtils.lerp(-2.22, -0.44, snap);
          armCharRightZ = THREE.MathUtils.lerp(-0.52, -0.34, snap);
          armCharLeftX = 0.28 - 0.48 * snap;
          armCharLeftZ = 0.5;
          torsoPitch = THREE.MathUtils.lerp(-0.14, 0.28, snap);
          headPitch = 0.08 * snap;
          pelvisY = 0.36 - 0.04 * snap;
          squashY = 0.93;
          squashX = 1.05;
          toolTargetRotX = Math.PI * 0.48;
          toolTargetRotY = 0.06;
          isSmiling = true;
        } else {
          const t = (p - 0.68) / 0.32;
          armCharRightX = THREE.MathUtils.lerp(-0.44, -0.36, t);
          armCharRightZ = -0.38;
          armCharLeftX = THREE.MathUtils.lerp(-0.2, 0, t);
          armCharLeftZ = THREE.MathUtils.lerp(0.5, 0.34, t);
          torsoPitch = THREE.MathUtils.lerp(0.28, 0, t);
          toolTargetRotX = THREE.MathUtils.lerp(Math.PI * 0.48, Math.PI * 0.42, t);
          toolTargetRotY = THREE.MathUtils.lerp(0.06, 0.16, t);
        }
      }
    } else if (holdingRod && effectiveAction !== 'jump' && !isClimbing) {
      // Hold fishing rod angled gently outward-left away from head & ears
      const walkSwing =
        effectiveAction === 'walk' || effectiveAction === 'run'
          ? Math.sin(elapsed * (effectiveAction === 'run' ? 12 : 8.5)) * 0.12
          : 0;
      armCharRightX = -0.58 - walkSwing;
      armCharRightZ = -0.36;
    } else if (holdingNet && effectiveAction !== 'jump' && !isClimbing) {
      // Hold bug net naturally at chest/shoulder height, shaft resting cleanly behind right shoulder
      const walkBob =
        effectiveAction === 'walk' || effectiveAction === 'run'
          ? Math.sin(elapsed * 8.5) * 0.04
          : 0;
      armCharRightX = -1.16 + walkBob;
      armCharRightZ = -0.22;
    } else if (holdingTongs && effectiveAction !== 'jump' && !isClimbing) {
      // Two-handed chest-level carry of giant scissor-tongs on beach & seabed
      const walkBob =
        effectiveAction === 'walk' || effectiveAction === 'run'
          ? Math.sin(elapsed * 9) * 0.04
          : Math.sin(elapsed * 2.4) * 0.018;
      armCharRightX = -1.05 + walkBob;
      armCharLeftX = -1.05 + walkBob;
      armCharRightZ = 0.36;
      armCharLeftZ = -0.36;
      this.tongsRig?.setOpenAmount(0.28 + Math.sin(elapsed * 3.1) * 0.05);
    } else if (holdingWaterCan && effectiveAction !== 'jump' && !isClimbing) {
      const walkBob =
        effectiveAction === 'walk' || effectiveAction === 'run'
          ? Math.sin(elapsed * 8.5) * 0.06
          : 0;
      armCharRightX = -0.44 + walkBob;
      armCharRightZ = -0.34;
    } else if (holdingTool && effectiveAction === 'idle' && !isClimbing) {
      armCharRightX = -0.36;
      armCharRightZ = -0.38;
    } else if (holdingUmbrella && effectiveAction !== 'jump' && !isClimbing) {
      // Hold right arm comfortably outward & forward so umbrella stands clear of head, ears & hats!
      const gentleWalk =
        effectiveAction === 'walk' || effectiveAction === 'run'
          ? Math.sin(elapsed * 8) * 0.03
          : 0;
      armCharRightX = -0.58 + gentleWalk;
      armCharRightZ = -0.68;
    } else if (holdingStick && effectiveAction === 'idle' && !isClimbing) {
      armCharRightX = -0.38;
      armCharRightZ = -0.4;
    }

    const dampK = this.swingKind || this.fishingPose !== 'none' ? 28 : 14;
    const damp = (curr: number, target: number) =>
      THREE.MathUtils.damp(curr, target, dampK, dt);

    this.pelvisGroup.position.y = damp(this.pelvisGroup.position.y, pelvisY);
    this.pelvisGroup.position.z = damp(this.pelvisGroup.position.z, pelvisZ);
    this.pelvisGroup.rotation.x = damp(this.pelvisGroup.rotation.x, pelvisPitch);
    this.torsoGroup.rotation.x = damp(this.torsoGroup.rotation.x, torsoPitch);
    this.torsoGroup.rotation.y = damp(this.torsoGroup.rotation.y, torsoYaw);
    this.torsoGroup.rotation.z = damp(this.torsoGroup.rotation.z, torsoRoll);
    this.headPivot.rotation.x = damp(this.headPivot.rotation.x, headPitch);
    this.headPivot.rotation.y = damp(this.headPivot.rotation.y, headYaw);
    this.headPivot.rotation.z = damp(this.headPivot.rotation.z, headRoll);

    this.legCharRightPivot.rotation.x = damp(
      this.legCharRightPivot.rotation.x,
      legRX,
    );
    this.legCharLeftPivot.rotation.x = damp(
      this.legCharLeftPivot.rotation.x,
      legLX,
    );
    const targetLegStraddle = dragonActiveNow
      ? 1.02
      : this.ridingSpringHorse && effectiveAction === 'sit'
        ? 0.24
        : 0;
    const targetLegHipX = dragonActiveNow ? 0.205 : 0.135;
    this.legCharRightPivot.position.x = damp(
      this.legCharRightPivot.position.x,
      -targetLegHipX,
    );
    this.legCharLeftPivot.position.x = damp(
      this.legCharLeftPivot.position.x,
      targetLegHipX,
    );
    this.legCharRightPivot.rotation.z = damp(
      this.legCharRightPivot.rotation.z,
      -targetLegStraddle,
    );
    this.legCharLeftPivot.rotation.z = damp(
      this.legCharLeftPivot.rotation.z,
      targetLegStraddle,
    );
    this.shadowMesh.scale.setScalar(dragonActiveNow ? 2.55 : 1.0);
    this.shadowMesh.visible = !(
      (this.ridingSpringHorse || this.hideSeatShadow) &&
      effectiveAction === 'sit'
    );

    this.armCharRightPivot.rotation.x = damp(
      this.armCharRightPivot.rotation.x,
      armCharRightX,
    );
    this.armCharRightPivot.rotation.z = damp(
      this.armCharRightPivot.rotation.z,
      armCharRightZ,
    );
    this.armCharLeftPivot.rotation.x = damp(
      this.armCharLeftPivot.rotation.x,
      armCharLeftX,
    );
    this.armCharLeftPivot.rotation.z = damp(
      this.armCharLeftPivot.rotation.z,
      armCharLeftZ,
    );

    if (this.activeToolGroup) {
      this.activeToolGroup.rotation.x = damp(
        this.activeToolGroup.rotation.x,
        toolTargetRotX,
      );
      this.activeToolGroup.rotation.y = damp(
        this.activeToolGroup.rotation.y,
        toolTargetRotY,
      );
      this.activeToolGroup.rotation.z = damp(
        this.activeToolGroup.rotation.z,
        toolTargetRotZ,
      );
    }

    if (this.rodRig) {
      this.rodBendCurrent = THREE.MathUtils.damp(
        this.rodBendCurrent,
        this.rodBendTarget,
        16,
        dt,
      );
      this.rodRig.setBend(this.rodBendCurrent);
      if (this.fishingPose === 'none' && this.activeToolGroup) {
        this.root.updateMatrixWorld(true);
        this.root.getWorldQuaternion(this._rootWorldQuat);
        this.rodRig.tipAnchor.getWorldQuaternion(this._tipWorldQuat);
        this.rodRig.idleBobberGroup.quaternion
          .copy(this._tipWorldQuat)
          .invert()
          .multiply(this._rootWorldQuat);
        const lineSway = Math.sin(elapsed * 2.8) * 0.05 + moveSpeedNormalized * 0.14;
        this.rodRig.idleBobberGroup.rotateX(lineSway);
      }
    }

    if (this.caughtFishAnchor.visible) {
      const baseAnchorY =
        this.caughtCarryMode === 'hug'
          ? 0.25
          : this.caughtKind === 'bug'
            ? 0.34
            : 0.31;
      this.caughtFishAnchor.position.y =
        baseAnchorY + Math.sin(elapsed * 5.2) * 0.018;
    }

    // Keep Leaf Umbrella stem upright in world space regardless of arm/torso pitch!
    if (this.umbrellaStemGroup) {
      this.umbrellaStemGroup.rotation.x = -(
        this.armCharRightPivot.rotation.x +
        this.torsoGroup.rotation.x +
        this.pelvisGroup.rotation.x
      );
      this.umbrellaStemGroup.rotation.z = -(
        this.armCharRightPivot.rotation.z + this.torsoGroup.rotation.z
      );
    }

    this.tailPivot.rotation.y = damp(this.tailPivot.rotation.y, tailYaw);
    const rabbitIdleTailPitch =
      this.species === 'rabbit' ? Math.sin(elapsed * 4.2) * 0.065 : 0;
    this.tailPivot.rotation.x = damp(
      this.tailPivot.rotation.x,
      tailPitch + rabbitIdleTailPitch,
    );

    this.characterGroup.position.y = THREE.MathUtils.damp(
      this.characterGroup.position.y,
      targetMountLift,
      22,
      dt,
    );
    if (dragonActiveNow && this.dragonMountHandle) {
      animateCreatureModel(
        this.dragonMountHandle,
        isAirborne ? 'fly' : moveSpeedNormalized > 0.04 ? 'walk' : 'idle',
        elapsed,
        dt,
        moveSpeedNormalized,
        bankingRoll,
        isAirborne,
      );
    }
    if (showMount && this.skateWheels.length > 0 && moveSpeedNormalized > 0.04 && !isClimbing && !isAirborne) {
      this.skateWheelSpinAngle += dt * (effectiveAction === 'run' ? 24 : 14);
      for (let i = 0; i < this.skateWheels.length; i++) {
        this.skateWheels[i].rotation.x = this.skateWheelSpinAngle;
      }
    }

    const targetDivePitch =
      isDiving && !dragonActiveNow && this.caughtKind === null
        ? moveSpeedNormalized > 0.08
          ? 0.72
          : 0.18
        : 0;
    this.characterGroup.rotation.x = damp(
      this.characterGroup.rotation.x,
      housePose === 'sleep' ? -Math.PI / 2 : targetDivePitch,
    );
    this.characterGroup.scale.x = damp(this.characterGroup.scale.x, squashX);
    this.characterGroup.scale.y = damp(this.characterGroup.scale.y, squashY);
    this.characterGroup.scale.z = damp(this.characterGroup.scale.z, squashX);

    const verticalTarget = (pelvisY - 0.36) * 2.2;
    const springForce =
      -110 * (this.earBounce - verticalTarget) - 10 * this.earBounceVel;
    this.earBounceVel += springForce * dt;
    this.earBounce += this.earBounceVel * dt;

    if (this.species === 'dog') {
      const idleSwayZ =
        Math.sin(elapsed * 2.15) * 0.05 + Math.sin(elapsed * 0.95) * 0.022;
      const perkR =
        Math.pow(Math.max(0, Math.sin(elapsed * 1.05)), 16) * 0.085;
      const perkL =
        Math.pow(Math.max(0, Math.sin(elapsed * 1.05 + 2.1)), 16) * 0.085;
      const idlePitch = Math.sin(elapsed * 1.8) * 0.055;
      const earFlap =
        Math.abs(this.earBounce) * 0.48 +
        (effectiveAction === 'run'
          ? 0.22
          : effectiveAction === 'cheer'
            ? 0.14
            : 0);
      this.earRightPivot.rotation.z = damp(
        this.earRightPivot.rotation.z,
        this.earBaseRightZ - earFlap - Math.max(0, idleSwayZ) - perkR,
      );
      this.earLeftPivot.rotation.z = damp(
        this.earLeftPivot.rotation.z,
        this.earBaseLeftZ + earFlap + Math.max(0, -idleSwayZ) + perkL,
      );
      this.earRightPivot.rotation.x = damp(
        this.earRightPivot.rotation.x,
        this.earBaseRightX + idlePitch - this.earBounce * 0.32,
      );
      this.earLeftPivot.rotation.x = damp(
        this.earLeftPivot.rotation.x,
        this.earBaseLeftX + idlePitch * 0.9 - this.earBounce * 0.32,
      );
    } else {
      const earTilt = THREE.MathUtils.clamp(-this.earBounce * 0.6, -0.4, 0.4);
      const swayX = Math.sin(elapsed * 2.05) * 0.075;
      const swayZ = Math.sin(elapsed * 1.4) * 0.045;
      const twitchR =
        Math.pow(Math.max(0, Math.sin(elapsed * 1.25)), 18) * 0.15;
      const twitchL =
        Math.pow(Math.max(0, Math.sin(elapsed * 1.25 + 2.4)), 18) * 0.15;
      const cheerFlop =
        effectiveAction === 'cheer' ? Math.sin(elapsed * 11.5) * 0.12 : 0;

      // When swept out beneath wide-brimmed/crown hats, keep rotation.z flared outward-downward cleanly
      const hatSafeFlapR = this.earHatCleared
        ? Math.max(0, swayZ) + twitchR * 0.4 + Math.abs(this.earBounce) * 0.16
        : swayZ + twitchR * 0.35 + cheerFlop;
      const hatSafeFlapL = this.earHatCleared
        ? Math.max(0, -swayZ) + twitchL * 0.4 + Math.abs(this.earBounce) * 0.16
        : swayZ - twitchL * 0.35 + cheerFlop;

      this.earRightPivot.rotation.x = damp(
        this.earRightPivot.rotation.x,
        this.earBaseRightX + earTilt + swayX + twitchR,
      );
      this.earLeftPivot.rotation.x = damp(
        this.earLeftPivot.rotation.x,
        this.earBaseLeftX + earTilt * 0.92 - swayX * 0.85 + twitchL,
      );
      this.earRightPivot.rotation.z = damp(
        this.earRightPivot.rotation.z,
        this.earBaseRightZ + hatSafeFlapR,
      );
      this.earLeftPivot.rotation.z = damp(
        this.earLeftPivot.rotation.z,
        this.earBaseLeftZ - hatSafeFlapL,
      );
    }

    this.shadowMesh.visible =
      !isClimbing && !isDiving && housePose !== 'sleep' && housePose !== 'bath';
    const heightAboveGround =
      Math.max(0, (dragonActiveNow ? 0 : this.pelvisGroup.position.y - 0.36)) +
      Math.max(0, this.characterGroup.position.y) +
      Math.max(0, airHeight);
    this.shadowMesh.position.y = 0.024 - Math.max(0, airHeight);
    const baseShadowMult = dragonActiveNow ? 1.55 : 1.0;
    const shadowScale =
      THREE.MathUtils.clamp(1 - heightAboveGround * 0.08, 0.55, 1.05) *
      baseShadowMult;
    this.shadowMesh.scale.setScalar(shadowScale);
    (this.shadowMesh.material as THREE.MeshBasicMaterial).opacity =
      THREE.MathUtils.clamp(0.92 - heightAboveGround * 0.06, 0.25, 0.92);

    const updateEye = (eye: Eye3DAssembly | null) => {
      if (!eye) return;
      if (isHappyEyes) {
        eye.openParts.visible = false;
        eye.happyArc.visible = true;
      } else {
        eye.openParts.visible = true;
        eye.happyArc.visible = false;
        const targetYScale = this.isBlinking ? 0.1 : 1.0;
        eye.openParts.scale.y = THREE.MathUtils.damp(
          eye.openParts.scale.y,
          targetYScale,
          28,
          dt,
        );
      }
    };
    updateEye(this.leftEye);
    updateEye(this.rightEye);

    if (this.mouthClosedGroup && this.mouthHappyGroup) {
      this.mouthClosedGroup.visible = !isSmiling;
      this.mouthHappyGroup.visible = isSmiling;
    }
  }

  public dispose() {
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
  }
}
