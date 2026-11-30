import * as THREE from 'three';
import {
  ActionType,
  CharacterSpecies,
  OutfitConfig,
} from '../types/character';
import { createToonMaterial, getBlobShadowTexture } from '../engine/materials';
import { ToolId } from '../types/townSystem';
import { buildTool3DMesh } from '../utils/item3dPreview';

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
  private readonly handAnchorRight = new THREE.Group();
  private readonly backAnchor = new THREE.Group();

  // Dynamic umbrella upright pivot so umbrella never tilts into face
  private umbrellaStemGroup: THREE.Group | null = null;
  private activeToolGroup: THREE.Group | null = null;
  private equippedToolId: ToolId | null = null;
  private swingKind: 'chop' | 'mine' | null = null;
  private swingElapsed = 0;
  private readonly swingDuration = 0.62;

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

    this.backAnchor.position.set(0, 0.24, -0.23);
    this.torsoGroup.add(this.backAnchor);

    this.headPivot.position.set(0, 0.48, 0);
    this.torsoGroup.add(this.headPivot);

    this.pelvisGroup.add(this.pelvisOutfitGroup);
    this.torsoGroup.add(this.torsoOutfitGroup);
    this.armCharRightPivot.add(this.armRightOutfitGroup);
    this.armCharLeftPivot.add(this.armLeftOutfitGroup);
    this.legCharRightPivot.add(this.legRightOutfitGroup);
    this.legCharLeftPivot.add(this.legLeftOutfitGroup);
    this.headPivot.add(this.hatAnchor);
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

    this.clearAnatomyFromPivot(this.legCharRightPivot, this.legRightOutfitGroup);
    this.clearAnatomyFromPivot(this.legCharLeftPivot, this.legLeftOutfitGroup);
    this.clearAnatomyFromPivot(this.armCharRightPivot, this.armRightOutfitGroup);
    this.clearAnatomyFromPivot(this.armCharLeftPivot, this.armLeftOutfitGroup);
    this.clearAnatomyFromPivot(this.headPivot, this.hatAnchor);

    const furMat = createToonMaterial(outfit.furColor);
    const secMat = createToonMaterial(outfit.secondaryFurColor);
    const darkInkMat = createToonMaterial('#2A1B14');
    const shoeMat = createToonMaterial(
      species === 'dog' ? '#6B442A' : '#CF788C',
    );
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

    // 2. Legs & Single-Piece Soleless Footwear
    const buildLegAndShoe = (pivot: THREE.Group) => {
      const legMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.072, 0.13, 8, 14),
        furMat,
      );
      legMesh.position.set(0, -0.145, 0);
      pivot.add(legMesh);

      const shoeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.098, 20, 14),
        shoeMat,
      );
      shoeMesh.scale.set(0.98, 0.78, 1.3);
      shoeMesh.position.set(0, -0.305, 0.042);
      pivot.add(shoeMesh);
    };
    buildLegAndShoe(this.legCharRightPivot);
    buildLegAndShoe(this.legCharLeftPivot);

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
      const pom = new THREE.Mesh(
        new THREE.SphereGeometry(0.092, 18, 14),
        furMat,
      );
      pom.position.set(0, 0.01, -0.032);
      this.tailPivot.add(pom);
      const pomTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.058, 14, 10),
        secMat,
      );
      pomTop.position.set(0, 0.028, -0.075);
      this.tailPivot.add(pomTop);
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

      // Soft rounded teardrop floppy ears scaled cleanly for 0.405 head
      this.earRightPivot.position.set(-0.37, 0.52, 0.0);
      this.earLeftPivot.position.set(0.37, 0.52, 0.0);
      this.headPivot.add(this.earRightPivot, this.earLeftPivot);

      const dogEarPts = [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.056, 0.03),
        new THREE.Vector2(0.102, 0.13),
        new THREE.Vector2(0.115, 0.24),
        new THREE.Vector2(0.082, 0.32),
        new THREE.Vector2(0.001, 0.34),
      ];
      const dogEarGeo = new THREE.LatheGeometry(dogEarPts, 20);
      dogEarGeo.rotateX(Math.PI);

      const earMat = createToonMaterial(
        new THREE.Color(outfit.furColor).multiplyScalar(0.84).getStyle(),
      );
      const buildDogEar = (pivot: THREE.Group, isNegX: boolean) => {
        const ear = new THREE.Mesh(dogEarGeo.clone(), earMat);
        ear.scale.set(0.54, 1.0, 1.12);
        ear.rotation.z = isNegX ? -0.34 : 0.34;
        pivot.add(ear);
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

      this.earRightPivot.position.set(-0.148, 0.66, -0.02);
      this.earLeftPivot.position.set(0.148, 0.66, -0.02);
      this.headPivot.add(this.earRightPivot, this.earLeftPivot);

      const buildBunnyEar = (pivot: THREE.Group, isNegX: boolean) => {
        const earGroup = new THREE.Group();
        earGroup.rotation.z = isNegX ? 0.17 : -0.15;
        earGroup.rotation.x = isNegX ? 0.04 : 0.08;

        const outer = new THREE.Mesh(
          new THREE.SphereGeometry(0.096, 24, 20),
          furMat,
        );
        outer.scale.set(0.94, 2.55, 0.45);
        outer.position.set(0, 0.24, 0);
        earGroup.add(outer);

        const inner = new THREE.Mesh(
          new THREE.SphereGeometry(0.068, 20, 16),
          secMat,
        );
        inner.scale.set(0.7, 1.9, 0.2);
        inner.position.set(0, 0.225, 0.033);
        earGroup.add(inner);

        pivot.add(earGroup);
      };
      buildBunnyEar(this.earRightPivot, true);
      buildBunnyEar(this.earLeftPivot, false);
    }

    this.applyOutfit(outfit);
  }

  private clearAnatomyFromPivot(pivot: THREE.Group, keepGroup: THREE.Group) {
    const toRemove: THREE.Object3D[] = [];
    for (const child of pivot.children) {
      if (child !== keepGroup && child !== this.handAnchorRight) {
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
    disposeGroupChildren(this.backAnchor);
    this.umbrellaStemGroup = null;
    this.activeToolGroup = null;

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

    // --- 1. TOPS ---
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
    if (this.equippedToolId) {
      const toolGroup = buildTool3DMesh(this.equippedToolId);
      toolGroup.position.set(-0.02, -0.01, 0.035);
      toolGroup.rotation.set(Math.PI * 0.42, 0.16, -0.1);
      this.activeToolGroup = toolGroup;
      this.handAnchorRight.add(toolGroup);
    }
    if (outfit.prop === 'wooden-stick' && !this.equippedToolId) {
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
    } else if (outfit.prop === 'leaf-umbrella' && !this.equippedToolId) {
      const stemMat = createToonMaterial('#73AA5E');
      const stemRingMat = createToonMaterial('#5B8E48');
      const handleMat = createToonMaterial('#8B5E3B');
      const leafMat = createToonMaterial('#4B9E5C', { side: THREE.DoubleSide });
      const leafTopAccentMat = createToonMaterial('#63B96E');
      const ribMat = createToonMaterial('#3F824B');

      const umbGroup = new THREE.Group();
      umbGroup.position.set(-0.025, 0.0, 0.025);

      // Smooth wooden grip + cute J-hook handle held cleanly in paw
      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.15, 12),
        handleMat,
      );
      grip.position.y = -0.015;
      umbGroup.add(grip);

      const hookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.08, 0),
        new THREE.Vector3(-0.022, -0.135, 0),
        new THREE.Vector3(-0.065, -0.125, 0),
      ]);
      const hook = new THREE.Mesh(
        new THREE.TubeGeometry(hookCurve, 10, 0.018, 8, false),
        handleMat,
      );
      umbGroup.add(hook);

      // Cozy height: comfortably right above head (clears dog head & bunny ears without floating too high!)
      const stemHeight = isRabbit ? 1.38 : 1.18;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.017, 0.021, stemHeight, 10),
        stemMat,
      );
      stem.position.y = stemHeight / 2 + 0.05;
      umbGroup.add(stem);

      // Subtle bamboo/plant node rings along stem for craft detail
      for (const frac of [0.35, 0.7]) {
        const nodeRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.022, 0.005, 6, 12),
          stemRingMat,
        );
        nodeRing.rotation.x = Math.PI / 2;
        nodeRing.position.y = 0.05 + stemHeight * frac;
        umbGroup.add(nodeRing);
      }

      // Sculpted Curved Leaf Canopy (Lathe dome + underside ribs + cute leaf curl tip, stem stops cleanly inside!)
      const canopyGroup = new THREE.Group();
      canopyGroup.position.set(0.04, stemHeight + 0.03, -0.02);
      canopyGroup.rotation.z = -0.07;
      canopyGroup.rotation.x = -0.05;

      const domePts = [
        new THREE.Vector2(0.001, 0.18),
        new THREE.Vector2(0.16, 0.165),
        new THREE.Vector2(0.34, 0.115),
        new THREE.Vector2(0.49, 0.04),
        new THREE.Vector2(0.58, -0.045),
        new THREE.Vector2(0.56, -0.06),
        new THREE.Vector2(0.46, 0.02),
        new THREE.Vector2(0.16, 0.14),
        new THREE.Vector2(0.001, 0.155),
      ];
      const domeGeo = new THREE.LatheGeometry(domePts, 24);
      const domeMesh = new THREE.Mesh(domeGeo, leafMat);
      domeMesh.scale.set(1.04, 1.0, 0.96);
      canopyGroup.add(domeMesh);

      // Center wooden hub underneath where stem attaches cleanly
      const underHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.032, 0.04, 12),
        handleMat,
      );
      underHub.position.y = 0.125;
      canopyGroup.add(underHub);

      // 8 delicate leaf ribs radiating cleanly on the underside + subtle top vein ridges
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.135, 0),
          new THREE.Vector3(Math.cos(angle) * 0.28, 0.09, Math.sin(angle) * 0.28),
          new THREE.Vector3(Math.cos(angle) * 0.54, -0.04, Math.sin(angle) * 0.54),
        ]);
        const rib = new THREE.Mesh(
          new THREE.TubeGeometry(ribCurve, 8, 0.008, 6, false),
          ribMat,
        );
        canopyGroup.add(rib);
      }

      // Cute small curled leaf bud finial on top (NOT a long stem piercing through!)
      const topButton = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 12, 10),
        leafTopAccentMat,
      );
      topButton.scale.set(1, 0.85, 1);
      topButton.position.y = 0.185;
      canopyGroup.add(topButton);

      const leafCurlCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.19, 0),
        new THREE.Vector3(0.02, 0.245, 0),
        new THREE.Vector3(0.055, 0.255, 0.015),
      ]);
      const leafCurl = new THREE.Mesh(
        new THREE.TubeGeometry(leafCurlCurve, 8, 0.011, 6, false),
        stemMat,
      );
      canopyGroup.add(leafCurl);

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

      const stemHeight = isRabbit ? 1.38 : 1.18;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.019, stemHeight, 10),
        handleMat,
      );
      stem.position.y = stemHeight / 2 + 0.05;
      paraGroup.add(stem);

      const domeGroup = new THREE.Group();
      domeGroup.position.set(0.03, stemHeight + 0.03, -0.02);
      domeGroup.rotation.z = -0.06;

      // 8-gore striped pastel canopy
      const sliceAngle = (Math.PI * 2) / 8;
      for (let i = 0; i < 8; i++) {
        const gorePts = [
          new THREE.Vector2(0.001, 0.18),
          new THREE.Vector2(0.22, 0.14),
          new THREE.Vector2(0.45, 0.04),
          new THREE.Vector2(0.58, -0.06),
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
  }

  public setEquippedTool(toolId: ToolId | null) {
    if (this.equippedToolId === toolId) return;
    this.equippedToolId = toolId;
    this.applyOutfit(this.outfit);
  }

  public triggerSwing(kind: 'chop' | 'mine') {
    this.swingKind = kind;
    this.swingElapsed = 0;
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
  ) {
    const dt = Math.min(delta, 0.05);

    const effectiveAction: ActionType = isAirborne
      ? 'jump'
      : forceSit
        ? 'sit'
        : moveSpeedNormalized > 0.62
          ? 'run'
          : moveSpeedNormalized > 0.08
            ? 'walk'
            : this.currentAction;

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

    const holdingTool = this.equippedToolId !== null;
    const holdingUmbrella =
      !holdingTool &&
      (this.outfit.prop === 'leaf-umbrella' ||
        this.outfit.prop === 'pastel-parasol');
    const holdingStick =
      !holdingTool &&
      (this.outfit.prop === 'wooden-stick' ||
        this.outfit.prop === 'star-lantern');

    let pelvisY = 0.36;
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

    if (isClimbing) {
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
    } else if (effectiveAction === 'run') {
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
    let toolTargetRotX = Math.PI * 0.42;
    let toolTargetRotY = 0.16;
    let toolTargetRotZ = -0.1;

    if (this.swingKind && !isClimbing) {
      const p = THREE.MathUtils.clamp(this.swingElapsed / this.swingDuration, 0, 1);
      if (this.swingKind === 'chop') {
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
    } else if (holdingTool && effectiveAction === 'idle' && !isClimbing) {
      armCharRightX = -0.36;
      armCharRightZ = -0.38;
    } else if (holdingUmbrella && effectiveAction !== 'jump' && !isClimbing) {
      // Hold right arm comfortably outward & forward so umbrella stands clear of body & face!
      armCharRightX = -0.62;
      armCharRightZ = -0.48;
    } else if (holdingStick && effectiveAction === 'idle' && !isClimbing) {
      armCharRightX = -0.38;
      armCharRightZ = -0.4;
    }

    const dampK = this.swingKind ? 28 : 14;
    const damp = (curr: number, target: number) =>
      THREE.MathUtils.damp(curr, target, dampK, dt);

    this.pelvisGroup.position.y = damp(this.pelvisGroup.position.y, pelvisY);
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
    this.tailPivot.rotation.x = damp(this.tailPivot.rotation.x, tailPitch);

    this.characterGroup.scale.x = damp(this.characterGroup.scale.x, squashX);
    this.characterGroup.scale.y = damp(this.characterGroup.scale.y, squashY);
    this.characterGroup.scale.z = damp(this.characterGroup.scale.z, squashX);

    const verticalTarget = (pelvisY - 0.36) * 2.2;
    const springForce =
      -110 * (this.earBounce - verticalTarget) - 10 * this.earBounceVel;
    this.earBounceVel += springForce * dt;
    this.earBounce += this.earBounceVel * dt;

    if (this.species === 'dog') {
      const earFlap =
        Math.abs(this.earBounce) * 0.42 + (effectiveAction === 'run' ? 0.22 : 0);
      this.earRightPivot.rotation.z = damp(
        this.earRightPivot.rotation.z,
        -0.08 - earFlap,
      );
      this.earLeftPivot.rotation.z = damp(
        this.earLeftPivot.rotation.z,
        0.08 + earFlap,
      );
    } else {
      const earTilt = THREE.MathUtils.clamp(-this.earBounce * 0.55, -0.4, 0.4);
      this.earRightPivot.rotation.x = damp(
        this.earRightPivot.rotation.x,
        earTilt + Math.sin(elapsed * 1.9) * 0.035,
      );
      this.earLeftPivot.rotation.x = damp(
        this.earLeftPivot.rotation.x,
        earTilt * 0.92 + Math.cos(elapsed * 2.1) * 0.035,
      );
    }

    this.shadowMesh.visible = !isClimbing;
    const heightAboveGround =
      Math.max(0, this.pelvisGroup.position.y - 0.36) + Math.max(0, airHeight);
    this.shadowMesh.position.y = 0.024 - Math.max(0, airHeight);
    const shadowScale = THREE.MathUtils.clamp(
      1 - heightAboveGround * 0.36,
      0.42,
      1.05,
    );
    this.shadowMesh.scale.setScalar(shadowScale);
    (this.shadowMesh.material as THREE.MeshBasicMaterial).opacity =
      THREE.MathUtils.clamp(0.92 - heightAboveGround * 0.42, 0.25, 0.92);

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
