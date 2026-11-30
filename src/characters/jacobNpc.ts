import * as THREE from 'three';
import { createToonMaterial, getBlobShadowTexture } from '../engine/materials';

export interface JacobPatrolWaypoint {
  x: number;
  z: number;
  pauseSec?: number;
}

/**
 * Connected lower-island dirt-path patrol loop ("Đảo nhỏ bên dưới")
 * covering the East plaza, South lookout, Portal trail, NE hill, and North trail.
 */
export const JACOB_INITIAL_SPAWN = {
  x: 4.65,
  z: -3.75,
  waypointIndex: 16,
  rotY: 0.85,
};

const JACOB_PATH_WAYPOINTS: JacobPatrolWaypoint[] = [
  { x: 1.0, z: 1.6, pauseSec: 1.8 },
  { x: 1.15, z: 2.8 },
  { x: 1.7, z: 5.0 },
  { x: 2.25, z: 8.1 },
  { x: 1.85, z: 9.7, pauseSec: 2.6 },
  { x: 2.25, z: 8.1 },
  { x: 1.7, z: 5.0 },
  { x: 1.15, z: 2.8 },
  { x: 1.5, z: 1.9, pauseSec: 1.2 },
  { x: 3.9, z: 1.55 },
  { x: 4.85, z: 1.35, pauseSec: 2.2 },
  { x: 3.9, z: 1.55 },
  { x: 1.5, z: 1.9 },
  { x: 0.75, z: 0.8 },
  { x: 2.55, z: -1.6 },
  { x: 4.65, z: -3.75 },
  { x: 6.05, z: -5.05, pauseSec: 2.4 },
  { x: 4.65, z: -3.75 },
  { x: 2.55, z: -1.6 },
  { x: 2.0, z: -5.1 },
  { x: 1.65, z: -7.6, pauseSec: 2.0 },
  { x: 2.0, z: -5.1 },
  { x: 2.55, z: -1.6 },
  { x: 0.75, z: 0.8 },
];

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

export class JacobBearNpc {
  public readonly root = new THREE.Group();
  public readonly rayTargets: THREE.Object3D[] = [];
  public readonly radius = 0.42;

  private readonly bodyGroup = new THREE.Group();
  private readonly pelvisGroup = new THREE.Group();
  private readonly torsoGroup = new THREE.Group();
  private readonly headPivot = new THREE.Group();
  private readonly armRightPivot = new THREE.Group();
  private readonly armLeftPivot = new THREE.Group();
  private readonly legRightPivot = new THREE.Group();
  private readonly legLeftPivot = new THREE.Group();
  private readonly tailPivot = new THREE.Group();
  private readonly shadowMesh: THREE.Mesh;

  private readonly openEyes: THREE.Group[] = [];
  private readonly happyEyes: THREE.Mesh[] = [];

  private waypointIndex = JACOB_INITIAL_SPAWN.waypointIndex;
  private pauseTimer = 0.8;
  private waveTimer = 0;
  private blinkTimer = 2.6;
  private isBlinking = false;
  private walkCycle = 0;
  private hasGroundedOnce = false;

  constructor(
    startX = JACOB_INITIAL_SPAWN.x,
    startY = 0,
    startZ = JACOB_INITIAL_SPAWN.z,
    initialWaypoint = JACOB_INITIAL_SPAWN.waypointIndex,
  ) {
    this.waypointIndex = initialWaypoint;
    this.root.position.set(startX, startY, startZ);
    this.root.rotation.y = JACOB_INITIAL_SPAWN.rotY;

    const furMat = createToonMaterial('#7D4C2D');
    const furDarkMat = createToonMaterial('#63391E');
    const creamMat = createToonMaterial('#EBD1B2');
    const darkBrownMat = createToonMaterial('#352016');
    const cheekMat = createToonMaterial('#EC8B83');

    // Ranger Outfit Materials
    const shirtMat = createToonMaterial('#FBF4E7');
    const vestMat = createToonMaterial('#477E58', { side: THREE.DoubleSide });
    const vestTrimMat = createToonMaterial('#366445');
    const scarfMat = createToonMaterial('#DF7A38');
    const scarfRingMat = createToonMaterial('#E8BC52');
    const shortsMat = createToonMaterial('#5B4536');
    const beltMat = createToonMaterial('#452D1E');
    const brassMat = createToonMaterial('#F0C860');
    const bootUpperMat = createToonMaterial('#8B5634');
    const bootSoleMat = createToonMaterial('#3E2B22');

    // Backpack Materials
    const packMainMat = createToonMaterial('#D28440');
    const packFlapMat = createToonMaterial('#B06229');
    const packPouchMat = createToonMaterial('#C27434');
    const leatherMat = createToonMaterial('#6B4124');
    const bedrollMat = createToonMaterial('#5E9B72');
    const canteenMat = createToonMaterial('#68BBE3');

    // Ground contact shadow (not added to rayTargets so clicks only register on his body)
    const shadowGeo = new THREE.PlaneGeometry(1.02, 1.02);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: getBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.y = 0.025;
    this.shadowMesh.renderOrder = 2;
    this.root.add(this.shadowMesh);

    this.bodyGroup.scale.setScalar(1.08);
    this.root.add(this.bodyGroup);

    this.pelvisGroup.position.y = 0.36;
    this.bodyGroup.add(this.pelvisGroup);

    this.torsoGroup.position.y = 0.04;
    this.pelvisGroup.add(this.torsoGroup);

    // 1. TAILORED HENLEY SHIRT + SINGLE-SHELL LATHE RANGER VEST (matches CritterCharacterRig craft)
    const shirtPts = [
      new THREE.Vector2(0.001, 0.02),
      new THREE.Vector2(0.285, 0.035),
      new THREE.Vector2(0.282, 0.24),
      new THREE.Vector2(0.228, 0.41),
      new THREE.Vector2(0.15, 0.455),
      new THREE.Vector2(0.001, 0.46),
    ];
    const shirtMesh = new THREE.Mesh(
      new THREE.LatheGeometry(shirtPts, 24),
      shirtMat,
    );
    shirtMesh.scale.set(1.06, 1, 0.96);
    this.torsoGroup.add(shirtMesh);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.148, 0.02, 8, 20),
      shirtMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.445, 0);
    this.torsoGroup.add(collar);

    const vestPts = [
      new THREE.Vector2(0.302, 0.03),
      new THREE.Vector2(0.298, 0.24),
      new THREE.Vector2(0.245, 0.412),
      new THREE.Vector2(0.172, 0.448),
    ];
    const vestMesh = new THREE.Mesh(
      new THREE.LatheGeometry(vestPts, 24, 0.42, Math.PI * 2 - 0.84),
      vestMat,
    );
    vestMesh.scale.set(1.06, 1, 0.96);
    this.torsoGroup.add(vestMesh);

    // Vest folded lapels & buttoned chest pockets
    for (const side of [-1, 1]) {
      const lapel = createRoundedBox(0.068, 0.24, 0.028, 0.01, vestTrimMat);
      lapel.position.set(side * 0.13, 0.305, 0.242);
      lapel.rotation.set(-0.24, side * 0.38, side * -0.14);
      this.torsoGroup.add(lapel);

      const pocket = createRoundedBox(0.095, 0.088, 0.026, 0.01, vestTrimMat);
      pocket.position.set(side * 0.17, 0.14, 0.246);
      pocket.rotation.y = side * 0.52;
      this.torsoGroup.add(pocket);

      const snap = new THREE.Mesh(
        new THREE.SphereGeometry(0.015, 8, 6),
        brassMat,
      );
      snap.position.set(side * 0.178, 0.16, 0.258);
      this.torsoGroup.add(snap);
    }

    // Center shirt placket buttons
    for (const by of [0.22, 0.31]) {
      const sBtn = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 8, 6),
        leatherMat,
      );
      sBtn.scale.set(1, 1, 0.55);
      sBtn.position.set(0, by, 0.268);
      this.torsoGroup.add(sBtn);
    }

    // Layered Explorer Neckerchief with folded chest bandana & brass slide ring
    const scarfNeck = new THREE.Mesh(
      new THREE.TorusGeometry(0.165, 0.04, 10, 22),
      scarfMat,
    );
    scarfNeck.rotation.x = Math.PI / 2 + 0.1;
    scarfNeck.position.set(0, 0.445, 0.01);
    this.torsoGroup.add(scarfNeck);

    const bandanaFront = new THREE.Mesh(
      new THREE.ConeGeometry(0.115, 0.17, 4),
      scarfMat,
    );
    bandanaFront.rotation.x = Math.PI + 0.22;
    bandanaFront.rotation.y = Math.PI / 4;
    bandanaFront.scale.set(1.15, 1, 0.42);
    bandanaFront.position.set(0, 0.37, 0.215);
    this.torsoGroup.add(bandanaFront);

    const scarfTie = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.01, 6, 12),
      scarfRingMat,
    );
    scarfTie.position.set(0, 0.415, 0.205);
    this.torsoGroup.add(scarfTie);

    // 2. EXPLORER SHORTS, LEATHER BELT & BRASS BUCKLE
    const hipBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.282, 0.28, 0.145, 22),
      shortsMat,
    );
    hipBand.scale.set(1.06, 1, 0.96);
    hipBand.position.y = 0.035;
    this.pelvisGroup.add(hipBand);

    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(0.284, 0.022, 8, 24),
      beltMat,
    );
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.06, 0.96, 1);
    belt.position.y = 0.075;
    this.pelvisGroup.add(belt);

    const beltBuckle = createRoundedBox(0.076, 0.056, 0.028, 0.008, brassMat);
    beltBuckle.position.set(0, 0.075, 0.278);
    this.pelvisGroup.add(beltBuckle);

    // Stubby round bear tail
    this.tailPivot.position.set(0, 0.05, -0.275);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), furMat);
    tail.position.set(0, 0, -0.055);
    this.tailPivot.add(tail);
    this.pelvisGroup.add(this.tailPivot);

    // 3. DETAILED ADVENTURE BACKPACK + SHOULDER STRAPS + BEDROLL + CANTEEN
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.24, -0.355);

    const mainBag = createRoundedBox(0.39, 0.42, 0.21, 0.04, packMainMat);
    packGroup.add(mainBag);

    const topFlap = createRoundedBox(0.4, 0.145, 0.225, 0.032, packFlapMat);
    topFlap.position.set(0, 0.15, -0.01);
    topFlap.rotation.x = 0.06;
    packGroup.add(topFlap);

    for (const sx of [-0.095, 0.095]) {
      const leather = new THREE.Mesh(
        new THREE.BoxGeometry(0.038, 0.15, 0.024),
        leatherMat,
      );
      leather.position.set(sx, 0.115, -0.125);
      packGroup.add(leather);

      const buckle = new THREE.Mesh(
        new THREE.BoxGeometry(0.048, 0.034, 0.03),
        brassMat,
      );
      buckle.position.set(sx, 0.075, -0.128);
      packGroup.add(buckle);
    }

    const lowerPocket = createRoundedBox(
      0.29,
      0.165,
      0.092,
      0.026,
      packPouchMat,
    );
    lowerPocket.position.set(0, -0.095, -0.115);
    packGroup.add(lowerPocket);

    // Cute leaf-green explorer badge stitched on lower pack pocket
    const badge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.012, 12),
      vestMat,
    );
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0, -0.095, -0.165);
    packGroup.add(badge);

    // Side pockets + canteen bottle tucked in right pocket
    for (const sideX of [-0.21, 0.21]) {
      const sidePouch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.058, 0.17, 14),
        packPouchMat,
      );
      sidePouch.position.set(sideX, -0.055, 0);
      packGroup.add(sidePouch);
    }
    const canteen = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.13, 12),
      canteenMat,
    );
    canteen.position.set(0.21, 0.055, 0);
    const canteenCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.024, 0.032, 10),
      leatherMat,
    );
    canteenCap.position.set(0.21, 0.13, 0);
    packGroup.add(canteen, canteenCap);

    // Rolled sage sleeping bedroll strapped on top
    const bedroll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.37, 16),
      bedrollMat,
    );
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.268, 0.01);
    packGroup.add(bedroll);

    for (const rx of [-0.11, 0.11]) {
      const rollTie = new THREE.Mesh(
        new THREE.TorusGeometry(0.075, 0.011, 8, 16),
        leatherMat,
      );
      rollTie.rotation.y = Math.PI / 2;
      rollTie.position.set(rx, 0.268, 0.01);
      packGroup.add(rollTie);
    }

    const handleLoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.012, 8, 14, Math.PI),
      leatherMat,
    );
    handleLoop.position.set(0, 0.22, -0.09);
    packGroup.add(handleLoop);

    this.torsoGroup.add(packGroup);

    // Curved shoulder straps connecting backpack naturally over shoulders to front vest
    for (const side of [-1, 1]) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.135, 0.35, -0.24),
        new THREE.Vector3(side * 0.19, 0.445, -0.08),
        new THREE.Vector3(side * 0.205, 0.36, 0.12),
        new THREE.Vector3(side * 0.215, 0.16, 0.16),
        new THREE.Vector3(side * 0.19, 0.08, -0.2),
      ]);
      const strapMesh = new THREE.Mesh(
        new THREE.TubeGeometry(strapCurve, 18, 0.022, 7, false),
        leatherMat,
      );
      strapMesh.scale.set(1.25, 0.75, 1);
      this.torsoGroup.add(strapMesh);
    }

    // 4. HEAD PIVOT & EXPRESSIVE BEAR FACE
    this.headPivot.position.set(0, 0.48, 0.02);
    this.torsoGroup.add(this.headPivot);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.385, 28, 22),
      furMat,
    );
    head.scale.set(1.06, 0.96, 1.0);
    head.position.y = 0.285;
    this.headPivot.add(head);

    // Broad cozy bear snout + dark bear nose + nose bridge + friendly smile
    const snout = new THREE.Mesh(
      new THREE.SphereGeometry(0.162, 20, 14),
      creamMat,
    );
    snout.scale.set(1.18, 0.88, 0.92);
    snout.position.set(0, 0.222, 0.325);
    this.headPivot.add(snout);

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 14, 10),
      darkBrownMat,
    );
    nose.scale.set(1.24, 0.82, 0.9);
    nose.position.set(0, 0.278, 0.456);
    this.headPivot.add(nose);

    const smileCurve = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.011, 6, 14, Math.PI),
      darkBrownMat,
    );
    smileCurve.rotation.z = Math.PI;
    smileCurve.rotation.x = 0.18;
    smileCurve.position.set(0, 0.195, 0.438);
    this.headPivot.add(smileCurve);

    // Rounded bear ears + expressive eyebrows + rosy cheeks + eyes
    for (const side of [-1, 1]) {
      const earOuter = new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 16, 12),
        furMat,
      );
      earOuter.scale.set(1.0, 1.0, 0.56);
      earOuter.position.set(side * 0.285, 0.585, 0.01);
      const earInner = new THREE.Mesh(
        new THREE.SphereGeometry(0.076, 12, 10),
        creamMat,
      );
      earInner.scale.set(1.0, 1.0, 0.5);
      earInner.position.set(side * 0.285, 0.585, 0.048);
      this.headPivot.add(earOuter, earInner);

      const brow = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.014, 0.048, 4, 6),
        furDarkMat,
      );
      brow.rotation.z = Math.PI / 2 + side * -0.18;
      brow.position.set(side * 0.145, 0.415, 0.335);
      this.headPivot.add(brow);

      const cheek = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 10, 8),
        cheekMat,
      );
      cheek.scale.set(1.18, 0.72, 0.35);
      cheek.position.set(side * 0.235, 0.232, 0.312);
      cheek.rotation.y = side * 0.48;
      this.headPivot.add(cheek);

      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.148, 0.345, 0.34);
      const eyeBall = new THREE.Mesh(
        new THREE.SphereGeometry(0.037, 12, 10),
        darkBrownMat,
      );
      const eyeGlint = new THREE.Mesh(
        new THREE.SphereGeometry(0.013, 8, 6),
        createToonMaterial('#FFFFFF'),
      );
      eyeGlint.position.set(0.012, 0.014, 0.03);
      eyeGroup.add(eyeBall, eyeGlint);
      this.headPivot.add(eyeGroup);
      this.openEyes.push(eyeGroup);

      const happyArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.036, 0.01, 6, 12, Math.PI),
        darkBrownMat,
      );
      happyArc.position.set(side * 0.148, 0.345, 0.355);
      happyArc.visible = false;
      this.headPivot.add(happyArc);
      this.happyEyes.push(happyArc);
    }

    // 5. BEAR ARMS WITH ROLLED SHIRT SLEEVES & PAW PADS
    const buildArm = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.335, 0.4, 0.02);
      const shoulder = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 12, 10),
        shirtMat,
      );
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.086, 0.08, 0.14, 14),
        shirtMat,
      );
      sleeve.position.y = -0.07;
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.014, 6, 14),
        shirtMat,
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.14;
      const forearm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.078, 0.12, 6, 10),
        furMat,
      );
      forearm.position.y = -0.2;
      const paw = new THREE.Mesh(
        new THREE.SphereGeometry(0.082, 10, 8),
        creamMat,
      );
      paw.position.y = -0.285;
      pivot.add(shoulder, sleeve, cuff, forearm, paw);
      this.torsoGroup.add(pivot);
    };
    buildArm(-1, this.armRightPivot);
    buildArm(1, this.armLeftPivot);

    // 6. BEAR LEGS WITH FOLDED SHORTS CUFFS & HIKING BOOTS
    const buildLeg = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.16, -0.02, 0.01);
      const thigh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.118, 0.14, 14),
        shortsMat,
      );
      thigh.position.y = -0.065;
      const shortsCuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.116, 0.016, 6, 14),
        shortsMat,
      );
      shortsCuff.rotation.x = Math.PI / 2;
      shortsCuff.position.y = -0.132;
      const bootCollar = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.022, 7, 14),
        creamMat,
      );
      bootCollar.rotation.x = Math.PI / 2;
      bootCollar.position.y = -0.165;
      const bootUpper = new THREE.Mesh(
        new THREE.SphereGeometry(0.112, 12, 10),
        bootUpperMat,
      );
      bootUpper.scale.set(0.98, 0.72, 1.28);
      bootUpper.position.set(0, -0.225, 0.032);
      const bootSole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.108, 0.114, 0.038, 12),
        bootSoleMat,
      );
      bootSole.scale.set(0.98, 1, 1.26);
      bootSole.position.set(0, -0.275, 0.032);
      pivot.add(thigh, shortsCuff, bootCollar, bootUpper, bootSole);
      this.pelvisGroup.add(pivot);
    };
    buildLeg(-1, this.legRightPivot);
    buildLeg(1, this.legLeftPivot);

    // Register every visible body/outfit mesh (except ground shadow) for accurate Raycaster tapping
    this.bodyGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        this.rayTargets.push(obj);
      }
    });
  }

  public triggerWave() {
    this.waveTimer = 2.6;
  }

  public getHeadAnchor(out: THREE.Vector3): THREE.Vector3 {
    out.set(
      this.root.position.x,
      this.root.position.y + 1.66,
      this.root.position.z,
    );
    return out;
  }

  public update(
    delta: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerOnLowerIsland: boolean,
    isInteracting: boolean,
    getGroundHeight: (x: number, z: number, currentY?: number) => number,
    resolveCollision: (
      x: number,
      z: number,
      actorRadius?: number,
      currentY?: number,
    ) => { x: number; z: number },
  ) {
    const pos = this.root.position;
    if (!this.hasGroundedOnce) {
      pos.y = getGroundHeight(pos.x, pos.z, 0);
      this.hasGroundedOnce = true;
    }

    const distToPlayer = Math.hypot(playerX - pos.x, playerZ - pos.z);
    // Distance & level culling: pause Jacob's animations & AI when player is upstairs or far away
    if (
      (!playerOnLowerIsland || distToPlayer > 17.5) &&
      !isInteracting &&
      this.waveTimer <= 0
    ) {
      return;
    }

    const dt = Math.min(delta, 0.05);

    if (this.waveTimer > 0) {
      this.waveTimer = Math.max(0, this.waveTimer - dt);
    }

    // Blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (!this.isBlinking) {
        this.isBlinking = true;
        this.blinkTimer = 0.13;
      } else {
        this.isBlinking = false;
        this.blinkTimer = 2.5 + Math.random() * 2.4;
      }
    }

    const shouldPauseForPlayer =
      isInteracting ||
      this.waveTimer > 0 ||
      (playerOnLowerIsland && distToPlayer < 1.35);

    let isWalking = false;

    if (shouldPauseForPlayer) {
      if (playerOnLowerIsland && distToPlayer > 0.05) {
        const targetYaw = Math.atan2(playerX - pos.x, playerZ - pos.z);
        let diff = targetYaw - this.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.root.rotation.y += diff * Math.min(1, dt * 7.5);
      }
    } else if (this.pauseTimer > 0) {
      this.pauseTimer -= dt;
    } else {
      const wp = JACOB_PATH_WAYPOINTS[this.waypointIndex];
      const dx = wp.x - pos.x;
      const dz = wp.z - pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.22) {
        this.pauseTimer = wp.pauseSec ?? 0;
        this.waypointIndex =
          (this.waypointIndex + 1) % JACOB_PATH_WAYPOINTS.length;
      } else {
        isWalking = true;
        const speed = 1.08;
        const step = Math.min(dist, speed * dt);
        const nx = pos.x + (dx / dist) * step;
        const nz = pos.z + (dz / dist) * step;
        const safe = resolveCollision(nx, nz, this.radius, 0);
        pos.x = safe.x;
        pos.z = safe.z;

        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - this.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.root.rotation.y += diff * Math.min(1, dt * 6.5);
      }
    }

    const groundY = getGroundHeight(pos.x, pos.z, 0);
    pos.y = THREE.MathUtils.damp(pos.y, groundY, 18, dt);

    let pelvisY = 0.36;
    let torsoRoll = 0;
    let headPitch = 0;
    let headYaw = 0;
    let legRX = 0;
    let legLX = 0;
    let armRX = 0;
    let armRZ = -0.32;
    let armLX = 0;
    let armLZ = 0.32;
    let isHappy = false;

    if (this.waveTimer > 0) {
      const osc = Math.sin(elapsed * 8.0);
      pelvisY = 0.36 + Math.sin(elapsed * 4.0) * 0.02;
      torsoRoll = 0.05;
      armLZ = 2.35 + osc * 0.32;
      armLX = -0.18;
      isHappy = true;
    } else if (isWalking) {
      this.walkCycle += dt * 6.2;
      const s = Math.sin(this.walkCycle);
      const bounce = Math.abs(Math.cos(this.walkCycle));
      pelvisY = 0.36 + bounce * 0.045;
      torsoRoll = s * 0.05;
      legRX = s * 0.52;
      legLX = -s * 0.52;
      armRX = -s * 0.42;
      armLX = s * 0.42;
      armRZ = -0.34;
      armLZ = 0.34;
    } else {
      const breath = Math.sin(elapsed * 2.2);
      pelvisY = 0.36 + breath * 0.012;
      headPitch = breath * 0.03;
      headYaw = isInteracting ? 0 : Math.sin(elapsed * 0.9) * 0.16;
      armRZ = -0.32 - breath * 0.02;
      armLZ = 0.32 + breath * 0.02;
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
    this.legRightPivot.rotation.x = THREE.MathUtils.damp(
      this.legRightPivot.rotation.x,
      legRX,
      k,
      dt,
    );
    this.legLeftPivot.rotation.x = THREE.MathUtils.damp(
      this.legLeftPivot.rotation.x,
      legLX,
      k,
      dt,
    );
    this.armRightPivot.rotation.x = THREE.MathUtils.damp(
      this.armRightPivot.rotation.x,
      armRX,
      k,
      dt,
    );
    this.armRightPivot.rotation.z = THREE.MathUtils.damp(
      this.armRightPivot.rotation.z,
      armRZ,
      k,
      dt,
    );
    this.armLeftPivot.rotation.x = THREE.MathUtils.damp(
      this.armLeftPivot.rotation.x,
      armLX,
      k,
      dt,
    );
    this.armLeftPivot.rotation.z = THREE.MathUtils.damp(
      this.armLeftPivot.rotation.z,
      armLZ,
      k,
      dt,
    );
    this.tailPivot.rotation.y = Math.sin(elapsed * 4.5) * 0.16;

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
