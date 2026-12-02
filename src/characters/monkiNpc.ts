import * as THREE from 'three';
import { createToonMaterial, getBlobShadowTexture } from '../engine/materials';

export const MONKI_NPC_POS = {
  x: -0.95,
  z: -17.9,
  rotY: 0.35,
};

export const MONKI_CART_POS = {
  x: 0.25,
  z: -17.65,
  rotY: -0.22,
};

function createRoundedBox(
  w: number,
  h: number,
  d: number,
  r: number,
  mat: THREE.Material,
): THREE.Mesh {
  const hw = Math.max(0.005, w / 2 - r);
  const hh = Math.max(0.005, h / 2 - r);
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
    depth: Math.max(0.005, d - r * 2),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

export class MonkiNpc {
  public readonly root = new THREE.Group();
  public readonly monkiGroup = new THREE.Group();
  public readonly cartGroup = new THREE.Group();
  public readonly rayTargets: THREE.Object3D[] = [];
  public readonly radius = 0.44;

  private readonly bodyGroup = new THREE.Group();
  private readonly pelvisGroup = new THREE.Group();
  private readonly torsoGroup = new THREE.Group();
  private readonly headPivot = new THREE.Group();
  private readonly armRightPivot = new THREE.Group();
  private readonly armLeftPivot = new THREE.Group();
  private readonly legRightPivot = new THREE.Group();
  private readonly legLeftPivot = new THREE.Group();
  private readonly tailPivot = new THREE.Group();

  private readonly openEyes: THREE.Group[] = [];
  private readonly happyEyes: THREE.Mesh[] = [];

  private waveTimer = 0;
  private blinkTimer = 2.4;
  private isBlinking = false;
  private hasGroundedOnce = false;

  private readonly cartColliders: { x: number; z: number; radius: number }[];

  constructor(startY = 10.6) {
    this.monkiGroup.position.set(MONKI_NPC_POS.x, startY, MONKI_NPC_POS.z);
    this.monkiGroup.rotation.y = MONKI_NPC_POS.rotY;
    this.cartGroup.position.set(MONKI_CART_POS.x, startY, MONKI_CART_POS.z);
    this.cartGroup.rotation.y = MONKI_CART_POS.rotY;

    this.root.add(this.monkiGroup, this.cartGroup);

    // Precompute cart collision circles along its local X axis
    const cosR = Math.cos(MONKI_CART_POS.rotY);
    const sinR = Math.sin(MONKI_CART_POS.rotY);
    this.cartColliders = [
      {
        x: MONKI_CART_POS.x + cosR * -0.28,
        z: MONKI_CART_POS.z - sinR * -0.28,
        radius: 0.56,
      },
      {
        x: MONKI_CART_POS.x + cosR * 0.3,
        z: MONKI_CART_POS.z - sinR * 0.3,
        radius: 0.56,
      },
    ];

    this.buildMonkiCharacter();
    this.buildProduceCart();

    this.monkiGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj !== this.shadowMeshRef) {
        this.rayTargets.push(obj);
      }
    });
    this.cartGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj !== this.cartShadowRef) {
        this.rayTargets.push(obj);
      }
    });
  }

  private shadowMeshRef: THREE.Mesh | null = null;
  private cartShadowRef: THREE.Mesh | null = null;

  private buildMonkiCharacter() {
    const furMat = createToonMaterial('#8B5532');
    const furDarkMat = createToonMaterial('#63391E');
    const hairTuftMat = createToonMaterial('#4B2B17');
    const creamMat = createToonMaterial('#F7DEC2');
    const peachMat = createToonMaterial('#F5C8A8');
    const darkBrownMat = createToonMaterial('#2D1A12');
    const cheekMat = createToonMaterial('#F2918B');
    const glintMat = createToonMaterial('#FFFFFF');

    const shirtMat = createToonMaterial('#FFFDF5');
    const vestMat = createToonMaterial('#C57235', { side: THREE.DoubleSide });
    const vestTrimMat = createToonMaterial('#9E5523');
    const scarfMat = createToonMaterial('#2CB1A6');
    const scarfRingMat = createToonMaterial('#F5C451');
    const shortsMat = createToonMaterial('#4B3A2E');
    const beltMat = createToonMaterial('#3B2418');
    const brassMat = createToonMaterial('#F4CA5E');
    const bootMat = createToonMaterial('#764628');
    const bootSoleMat = createToonMaterial('#36241B');

    const shadowGeo = new THREE.PlaneGeometry(0.98, 0.98);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: getBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.88,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.y = 0.025;
    shadow.renderOrder = 2;
    this.shadowMeshRef = shadow;
    this.monkiGroup.add(shadow);

    this.bodyGroup.scale.setScalar(1.03);
    this.monkiGroup.add(this.bodyGroup);

    this.pelvisGroup.position.y = 0.34;
    this.bodyGroup.add(this.pelvisGroup);

    this.torsoGroup.position.y = 0.04;
    this.pelvisGroup.add(this.torsoGroup);

    // Shirt & warm merchant vest
    const shirtPts = [
      new THREE.Vector2(0.001, 0.02),
      new THREE.Vector2(0.24, 0.035),
      new THREE.Vector2(0.235, 0.22),
      new THREE.Vector2(0.19, 0.38),
      new THREE.Vector2(0.13, 0.42),
      new THREE.Vector2(0.001, 0.425),
    ];
    const shirtMesh = new THREE.Mesh(new THREE.LatheGeometry(shirtPts, 22), shirtMat);
    shirtMesh.scale.set(1.04, 1, 0.94);
    this.torsoGroup.add(shirtMesh);

    const vestPts = [
      new THREE.Vector2(0.254, 0.03),
      new THREE.Vector2(0.25, 0.22),
      new THREE.Vector2(0.205, 0.385),
      new THREE.Vector2(0.148, 0.415),
    ];
    const vestMesh = new THREE.Mesh(
      new THREE.LatheGeometry(vestPts, 22, 0.42, Math.PI * 2 - 0.84),
      vestMat,
    );
    vestMesh.scale.set(1.04, 1, 0.94);
    this.torsoGroup.add(vestMesh);

    for (const side of [-1, 1]) {
      const lapel = createRoundedBox(0.056, 0.2, 0.024, 0.009, vestTrimMat);
      lapel.position.set(side * 0.11, 0.28, 0.205);
      lapel.rotation.set(-0.22, side * 0.36, side * -0.12);
      this.torsoGroup.add(lapel);

      const pocket = createRoundedBox(0.082, 0.074, 0.022, 0.008, vestTrimMat);
      pocket.position.set(side * 0.145, 0.13, 0.21);
      pocket.rotation.y = side * 0.5;
      this.torsoGroup.add(pocket);
    }

    // Bright teal merchant bandana scarf
    const scarfNeck = new THREE.Mesh(
      new THREE.TorusGeometry(0.142, 0.036, 10, 20),
      scarfMat,
    );
    scarfNeck.rotation.x = Math.PI / 2 + 0.12;
    scarfNeck.position.set(0, 0.41, 0.01);
    this.torsoGroup.add(scarfNeck);

    const bandanaFront = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.15, 4),
      scarfMat,
    );
    bandanaFront.rotation.x = Math.PI + 0.22;
    bandanaFront.rotation.y = Math.PI / 4;
    bandanaFront.scale.set(1.12, 1, 0.4);
    bandanaFront.position.set(0, 0.34, 0.185);
    this.torsoGroup.add(bandanaFront);

    const scarfRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.024, 0.009, 6, 12),
      scarfRingMat,
    );
    scarfRing.position.set(0, 0.382, 0.175);
    this.torsoGroup.add(scarfRing);

    // Shorts & belt
    const hipBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.238, 0.236, 0.13, 20),
      shortsMat,
    );
    hipBand.scale.set(1.04, 1, 0.94);
    hipBand.position.y = 0.03;
    this.pelvisGroup.add(hipBand);

    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.02, 8, 22),
      beltMat,
    );
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.04, 0.94, 1);
    belt.position.y = 0.068;
    this.pelvisGroup.add(belt);

    const buckle = createRoundedBox(0.066, 0.048, 0.024, 0.007, brassMat);
    buckle.position.set(0, 0.068, 0.235);
    this.pelvisGroup.add(buckle);

    // Expressive curled monkey tail
    this.tailPivot.position.set(0, 0.06, -0.22);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.02, -0.02, -0.2),
      new THREE.Vector3(0.08, 0.14, -0.34),
      new THREE.Vector3(0.14, 0.34, -0.31),
      new THREE.Vector3(0.07, 0.42, -0.24),
    ]);
    const tailGeo = new THREE.TubeGeometry(tailCurve, 18, 0.036, 8, false);
    const tailMesh = new THREE.Mesh(tailGeo, furMat);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), creamMat);
    tailTip.position.set(0.07, 0.42, -0.24);
    this.tailPivot.add(tailMesh, tailTip);
    this.pelvisGroup.add(this.tailPivot);

    // Head Pivot — Cute & Handsome Monkey Face
    this.headPivot.position.set(0, 0.44, 0.02);
    this.torsoGroup.add(this.headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 26, 20), furMat);
    head.scale.set(1.04, 0.97, 1.0);
    head.position.y = 0.265;
    this.headPivot.add(head);

    // Heart-shaped cream face mask + cheerful muzzle
    for (const side of [-1, 1]) {
      const eyeMask = new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 12), creamMat);
      eyeMask.scale.set(0.95, 1.02, 0.45);
      eyeMask.position.set(side * 0.095, 0.3, 0.265);
      this.headPivot.add(eyeMask);
    }

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 14), peachMat);
    muzzle.scale.set(1.22, 0.85, 0.78);
    muzzle.position.set(0, 0.195, 0.29);
    this.headPivot.add(muzzle);

    // Neat little nostrils + handsome charming smile
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), darkBrownMat);
      nostril.scale.set(0.85, 1.2, 0.6);
      nostril.position.set(side * 0.032, 0.238, 0.398);
      this.headPivot.add(nostril);
    }

    const smileCurve = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.011, 6, 14, Math.PI),
      darkBrownMat,
    );
    smileCurve.rotation.z = Math.PI;
    smileCurve.rotation.x = 0.18;
    smileCurve.position.set(0, 0.172, 0.392);
    this.headPivot.add(smileCurve);

    // Stylish swept-up hair tuft (cute handsome vibe)
    const hairMain = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 12), hairTuftMat);
    hairMain.position.set(0.02, 0.61, 0.08);
    hairMain.rotation.set(0.32, 0, -0.35);
    const hairSide = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 10), hairTuftMat);
    hairSide.position.set(-0.06, 0.59, 0.11);
    hairSide.rotation.set(0.4, 0, 0.22);
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), hairTuftMat);
    hairBack.position.set(0, 0.57, 0.04);
    this.headPivot.add(hairMain, hairSide, hairBack);

    // Big signature monkey ears (round side ears with cream inner shell)
    for (const side of [-1, 1]) {
      const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 12), furMat);
      earOuter.scale.set(0.95, 1.0, 0.42);
      earOuter.position.set(side * 0.34, 0.29, 0.01);
      earOuter.rotation.y = side * -0.18;

      const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), peachMat);
      earInner.scale.set(0.9, 0.95, 0.36);
      earInner.position.set(side * 0.345, 0.29, 0.045);
      earInner.rotation.y = side * -0.18;
      this.headPivot.add(earOuter, earInner);

      const brow = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.013, 0.048, 4, 6),
        furDarkMat,
      );
      brow.rotation.z = Math.PI / 2 + side * -0.14;
      brow.position.set(side * 0.115, 0.382, 0.305);
      this.headPivot.add(brow);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), cheekMat);
      cheek.scale.set(1.18, 0.72, 0.32);
      cheek.position.set(side * 0.195, 0.215, 0.285);
      cheek.rotation.y = side * 0.48;
      this.headPivot.add(cheek);

      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.112, 0.31, 0.312);
      const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.041, 12, 10), darkBrownMat);
      const eyeGlint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), glintMat);
      eyeGlint.position.set(0.013, 0.016, 0.033);
      const eyeGlint2 = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 5), glintMat);
      eyeGlint2.position.set(-0.01, -0.011, 0.036);
      eyeGroup.add(eyeBall, eyeGlint, eyeGlint2);
      this.headPivot.add(eyeGroup);
      this.openEyes.push(eyeGroup);

      const happyArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.036, 0.01, 6, 12, Math.PI),
        darkBrownMat,
      );
      happyArc.position.set(side * 0.112, 0.31, 0.328);
      happyArc.visible = false;
      this.headPivot.add(happyArc);
      this.happyEyes.push(happyArc);
    }

    // Arms
    const buildArm = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.285, 0.37, 0.02);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), shirtMat);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.068, 0.12, 12), shirtMat);
      sleeve.position.y = -0.06;
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.12, 6, 10), furMat);
      forearm.position.y = -0.18;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), peachMat);
      paw.position.y = -0.265;
      pivot.add(shoulder, sleeve, forearm, paw);
      this.torsoGroup.add(pivot);
    };
    buildArm(-1, this.armRightPivot);
    buildArm(1, this.armLeftPivot);

    // Legs
    const buildLeg = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.135, -0.02, 0.01);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.098, 0.13, 12), shortsMat);
      thigh.position.y = -0.06;
      const bootCollar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.019, 6, 12), creamMat);
      bootCollar.rotation.x = Math.PI / 2;
      bootCollar.position.y = -0.15;
      const bootUpper = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), bootMat);
      bootUpper.scale.set(0.98, 0.72, 1.26);
      bootUpper.position.set(0, -0.205, 0.026);
      const bootSole = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.1, 0.034, 12), bootSoleMat);
      bootSole.scale.set(0.98, 1, 1.24);
      bootSole.position.set(0, -0.252, 0.026);
      pivot.add(thigh, bootCollar, bootUpper, bootSole);
      this.pelvisGroup.add(pivot);
    };
    buildLeg(-1, this.legRightPivot);
    buildLeg(1, this.legLeftPivot);
  }

  private buildProduceCart() {
    const woodMainMat = createToonMaterial('#A96D3F');
    const woodDarkMat = createToonMaterial('#724423');
    const woodLightMat = createToonMaterial('#C78954');
    const ironMat = createToonMaterial('#4B5563');
    const sackMat = createToonMaterial('#E4D1B1');
    const sackTieMat = createToonMaterial('#B98451');
    const canopyMat = createToonMaterial('#D95F43');
    const canopyCreamMat = createToonMaterial('#FFF6E3');

    const pumpkinMat = createToonMaterial('#EA7324');
    const carrotMat = createToonMaterial('#F97316');
    const leafMat = createToonMaterial('#4FA85A');
    const tomatoMat = createToonMaterial('#E53E3E');
    const cornMat = createToonMaterial('#FACC15');
    const appleMat = createToonMaterial('#DC2626');

    const cartShadowGeo = new THREE.PlaneGeometry(1.78, 1.32);
    cartShadowGeo.rotateX(-Math.PI / 2);
    const cartShadowMat = new THREE.MeshBasicMaterial({
      map: getBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
    });
    const cartShadow = new THREE.Mesh(cartShadowGeo, cartShadowMat);
    cartShadow.position.y = 0.025;
    cartShadow.renderOrder = 2;
    this.cartShadowRef = cartShadow;
    this.cartGroup.add(cartShadow);

    // Cart bed
    const bed = createRoundedBox(1.18, 0.12, 0.86, 0.025, woodMainMat);
    bed.position.set(0, 0.34, 0);
    this.cartGroup.add(bed);

    // Slatted wood side rails
    for (const sz of [-0.4, 0.4]) {
      const railTop = createRoundedBox(1.16, 0.065, 0.055, 0.015, woodLightMat);
      railTop.position.set(0, 0.56, sz);
      const railMid = createRoundedBox(1.16, 0.055, 0.045, 0.012, woodMainMat);
      railMid.position.set(0, 0.45, sz);
      this.cartGroup.add(railTop, railMid);

      for (const px of [-0.52, 0, 0.52]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), woodDarkMat);
        post.position.set(px, 0.47, sz);
        this.cartGroup.add(post);
      }
    }
    for (const sx of [-0.56, 0.56]) {
      const endRail = createRoundedBox(0.055, 0.22, 0.82, 0.015, woodMainMat);
      endRail.position.set(sx, 0.48, 0);
      this.cartGroup.add(endRail);
    }

    // Pulling handles on left (-X)
    for (const hz of [-0.26, 0.26]) {
      const handle = createRoundedBox(0.54, 0.055, 0.055, 0.014, woodDarkMat);
      handle.position.set(-0.78, 0.38, hz);
      handle.rotation.z = -0.14;
      this.cartGroup.add(handle);
    }
    const crossBar = createRoundedBox(0.055, 0.055, 0.62, 0.014, woodLightMat);
    crossBar.position.set(-1.02, 0.41, 0);
    this.cartGroup.add(crossBar);

    // Support kickstand leg at front left
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.34, 8), woodDarkMat);
    stand.position.set(-0.56, 0.17, 0);
    this.cartGroup.add(stand);

    // Two spoked wooden wheels
    for (const wz of [-0.47, 0.47]) {
      const wheel = new THREE.Group();
      wheel.position.set(0.08, 0.29, wz);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.034, 8, 20), woodDarkMat);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.288, 0.016, 6, 20), ironMat);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 12), ironMat);
      hub.rotation.x = Math.PI / 2;
      wheel.add(rim, tire, hub);

      for (let s = 0; s < 4; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.48, 0.024), woodLightMat);
        spoke.rotation.z = (s * Math.PI) / 4;
        wheel.add(spoke);
      }
      this.cartGroup.add(wheel);
    }

    // Cute striped awning canopy poles + roof above back half of cart
    for (const px of [-0.46, 0.46]) {
      for (const pz of [-0.39, 0.39]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.92, 8), woodDarkMat);
        pole.position.set(px, 0.88, pz);
        this.cartGroup.add(pole);
      }
    }
    const roofStripes = [-0.42, -0.21, 0, 0.21, 0.42];
    roofStripes.forEach((rx, idx) => {
      const stripe = createRoundedBox(
        0.22,
        0.075,
        0.96,
        0.02,
        idx % 2 === 0 ? canopyMat : canopyCreamMat,
      );
      stripe.position.set(rx, 1.35, 0);
      this.cartGroup.add(stripe);
    });

    // Burlap Grain / Flour Sacks piled neatly on the right side of the cart
    const buildSack = (x: number, y: number, z: number, scale: number, rotY: number) => {
      const sack = new THREE.Group();
      sack.position.set(x, y, z);
      sack.rotation.y = rotY;
      sack.scale.setScalar(scale);

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), sackMat);
      body.scale.set(0.95, 1.18, 0.85);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 12), sackTieMat);
      tie.rotation.x = Math.PI / 2;
      tie.position.y = 0.21;
      const topFold = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 10), sackMat);
      topFold.rotation.x = Math.PI;
      topFold.position.y = 0.255;
      sack.add(body, tie, topFold);
      this.cartGroup.add(sack);
    };
    buildSack(0.28, 0.56, -0.14, 1.0, 0.3);
    buildSack(0.32, 0.54, 0.17, 0.92, -0.45);
    buildSack(0.18, 0.72, 0.02, 0.82, 0.15);

    // Wooden veggie crate with Pumpkins, Carrots, Tomatoes, Corn & Apples!
    const crate = createRoundedBox(0.56, 0.18, 0.62, 0.018, woodLightMat);
    crate.position.set(-0.2, 0.47, 0);
    this.cartGroup.add(crate);

    // Big Pumpkin
    const pumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), pumpkinMat);
    pumpkin.scale.set(1.12, 0.86, 1.12);
    pumpkin.position.set(-0.28, 0.63, -0.14);
    const pumpkinStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.06, 6), leafMat);
    pumpkinStem.position.set(-0.28, 0.76, -0.14);
    this.cartGroup.add(pumpkin, pumpkinStem);

    // Carrots
    for (let i = 0; i < 3; i++) {
      const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.17, 8), carrotMat);
      carrot.position.set(-0.08 + i * 0.05, 0.61, -0.18 + (i % 2) * 0.07);
      carrot.rotation.set(0.95, 0.2 * i, 0.45);
      const greens = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), leafMat);
      greens.position.set(carrot.position.x - 0.04, 0.65, carrot.position.z - 0.05);
      this.cartGroup.add(carrot, greens);
    }

    // Tomatoes & Apples
    const tomatoCoords: [number, number, number][] = [
      [-0.3, 0.6, 0.14],
      [-0.18, 0.6, 0.18],
      [-0.22, 0.67, 0.11],
    ];
    for (const [tx, ty, tz] of tomatoCoords) {
      const tom = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), tomatoMat);
      tom.position.set(tx, ty, tz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.02, 5), leafMat);
      cap.position.set(tx, ty + 0.06, tz);
      this.cartGroup.add(tom, cap);
    }

    // Golden Corn Cobs & Red Apples
    for (let i = 0; i < 2; i++) {
      const corn = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.11, 5, 8), cornMat);
      corn.position.set(-0.04, 0.61, 0.08 + i * 0.1);
      corn.rotation.set(0.35, 0.4, 1.15);
      this.cartGroup.add(corn);

      const app = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), appleMat);
      app.position.set(-0.34, 0.61 + i * 0.06, 0.02 + i * 0.05);
      this.cartGroup.add(app);
    }
  }

  public triggerWave() {
    this.waveTimer = 2.6;
  }

  public getHeadAnchor(out: THREE.Vector3): THREE.Vector3 {
    out.set(
      this.monkiGroup.position.x,
      this.monkiGroup.position.y + 1.56,
      this.monkiGroup.position.z,
    );
    return out;
  }

  public resolveCollision(
    x: number,
    z: number,
    actorRadius = 0.36,
  ): { x: number; z: number } {
    let rx = x;
    let rz = z;

    const mdx = rx - this.monkiGroup.position.x;
    const mdz = rz - this.monkiGroup.position.z;
    const minMonki = actorRadius + this.radius;
    const mDistSq = mdx * mdx + mdz * mdz;
    if (mDistSq < minMonki * minMonki) {
      const d = Math.sqrt(mDistSq) || 0.001;
      rx = this.monkiGroup.position.x + (mdx / d) * minMonki;
      rz = this.monkiGroup.position.z + (mdz / d) * minMonki;
    }

    for (const c of this.cartColliders) {
      const cdx = rx - c.x;
      const cdz = rz - c.z;
      const minCart = actorRadius + c.radius;
      const cDistSq = cdx * cdx + cdz * cdz;
      if (cDistSq < minCart * minCart) {
        const d = Math.sqrt(cDistSq) || 0.001;
        rx = c.x + (cdx / d) * minCart;
        rz = c.z + (cdz / d) * minCart;
      }
    }

    return { x: rx, z: rz };
  }

  public update(
    delta: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerOnUpperPlateau: boolean,
    isInteracting: boolean,
    getGroundHeight: (x: number, z: number, currentY?: number) => number,
  ) {
    if (!this.hasGroundedOnce) {
      this.monkiGroup.position.y = getGroundHeight(
        this.monkiGroup.position.x,
        this.monkiGroup.position.z,
        11.0,
      );
      this.cartGroup.position.y = getGroundHeight(
        this.cartGroup.position.x,
        this.cartGroup.position.z,
        11.0,
      );
      this.hasGroundedOnce = true;
    }

    const pos = this.monkiGroup.position;
    const distToPlayer = Math.hypot(playerX - pos.x, playerZ - pos.z);
    if (
      (!playerOnUpperPlateau || distToPlayer > 18) &&
      !isInteracting &&
      this.waveTimer <= 0
    ) {
      return;
    }

    const dt = Math.min(delta, 0.05);
    if (this.waveTimer > 0) {
      this.waveTimer = Math.max(0, this.waveTimer - dt);
    }

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (!this.isBlinking) {
        this.isBlinking = true;
        this.blinkTimer = 0.13;
      } else {
        this.isBlinking = false;
        this.blinkTimer = 2.2 + Math.random() * 2.2;
      }
    }

    // Turn gently toward player when close or interacting, else return to friendly idle angle
    let targetYaw = MONKI_NPC_POS.rotY;
    if (playerOnUpperPlateau && (isInteracting || distToPlayer < 4.2)) {
      targetYaw = Math.atan2(playerX - pos.x, playerZ - pos.z);
    }
    let diff = targetYaw - this.monkiGroup.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.monkiGroup.rotation.y += diff * Math.min(1, dt * 6.5);

    const isHappy = this.waveTimer > 0 || isInteracting;
    const breath = Math.sin(elapsed * 2.4);
    let pelvisY = 0.34 + breath * 0.012;
    let torsoRoll = Math.sin(elapsed * 1.1) * 0.025;
    let headPitch = breath * 0.03;
    let headYaw = isInteracting || distToPlayer < 4.2 ? 0 : Math.sin(elapsed * 0.95) * 0.15;
    let armRZ = -0.32 - breath * 0.025;
    let armLZ = 0.32 + breath * 0.025;
    let armLX = 0;

    if (this.waveTimer > 0) {
      const osc = Math.sin(elapsed * 8.5);
      pelvisY = 0.34 + Math.sin(elapsed * 4.5) * 0.022;
      torsoRoll = 0.06;
      armLZ = 2.3 + osc * 0.34;
      armLX = -0.2;
    }

    const k = 12;
    this.pelvisGroup.position.y = THREE.MathUtils.damp(
      this.pelvisGroup.position.y,
      pelvisY,
      k,
      dt,
    );
    this.torsoGroup.rotation.z = THREE.MathUtils.damp(
      this.torsoGroup.rotation.z,
      torsoRoll,
      k,
      dt,
    );
    this.headPivot.rotation.x = THREE.MathUtils.damp(
      this.headPivot.rotation.x,
      headPitch,
      k,
      dt,
    );
    this.headPivot.rotation.y = THREE.MathUtils.damp(
      this.headPivot.rotation.y,
      headYaw,
      k,
      dt,
    );
    this.armRightPivot.rotation.z = THREE.MathUtils.damp(
      this.armRightPivot.rotation.z,
      armRZ,
      k,
      dt,
    );
    this.armLeftPivot.rotation.z = THREE.MathUtils.damp(
      this.armLeftPivot.rotation.z,
      armLZ,
      k,
      dt,
    );
    this.armLeftPivot.rotation.x = THREE.MathUtils.damp(
      this.armLeftPivot.rotation.x,
      armLX,
      k,
      dt,
    );
    this.tailPivot.rotation.y = Math.sin(elapsed * 3.8) * 0.24;
    this.tailPivot.rotation.x = Math.cos(elapsed * 2.2) * 0.08;

    for (let i = 0; i < this.openEyes.length; i++) {
      this.openEyes[i].visible = !isHappy;
      this.happyEyes[i].visible = isHappy;
      if (!isHappy) {
        const targetY = this.isBlinking ? 0.1 : 1.0;
        this.openEyes[i].scale.y = THREE.MathUtils.damp(
          this.openEyes[i].scale.y,
          targetY,
          26,
          dt,
        );
      }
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
