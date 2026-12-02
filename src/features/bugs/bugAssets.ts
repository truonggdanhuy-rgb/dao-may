import * as THREE from 'three';
import { createToonMaterial } from '../../engine/materials';
import { getBugDef } from './bugCatalog';

export interface BugRigMesh {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  wingLeftPivot: THREE.Group | null;
  wingRightPivot: THREE.Group | null;
}

function addBugCatchlightEyes(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  eyeMat: THREE.Material,
  shineMat: THREE.Material,
) {
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), eyeMat);
    eye.position.set(side * x, y, z);
    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.34, 6, 6),
      shineMat,
    );
    shine.position.set(
      side * (x + radius * 0.42),
      y + radius * 0.38,
      z + radius * 0.56,
    );
    parent.add(eye, shine);
  }
}

function addJointedInsectLegs(
  parent: THREE.Object3D,
  zPositions: number[],
  bodyWidth: number,
  legLen: number,
  legMat: THREE.Material,
) {
  for (const side of [-1, 1]) {
    zPositions.forEach((lz, idx) => {
      const yaw = side * (0.28 - idx * 0.26);
      const femur = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0055, legLen * 0.55, 3, 5),
        legMat,
      );
      femur.position.set(side * (bodyWidth + legLen * 0.18), -0.004, lz);
      femur.rotation.z = side * 1.12;
      femur.rotation.y = yaw;

      const tibia = new THREE.Mesh(
        new THREE.ConeGeometry(0.0055, legLen * 0.72, 5),
        legMat,
      );
      tibia.position.set(side * (bodyWidth + legLen * 0.46), -0.025, lz);
      tibia.rotation.z = side * 2.55;
      tibia.rotation.y = yaw;

      parent.add(femur, tibia);
    });
  }
}

export function buildBug3DMesh(bugId: string): BugRigMesh {
  const def = getBugDef(bugId);
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  let wingLeftPivot: THREE.Group | null = null;
  let wingRightPivot: THREE.Group | null = null;

  const glowOpts = def.glowColor
    ? { emissive: def.glowColor, emissiveIntensity: 0.62 }
    : {};
  const primaryMat = createToonMaterial(def.primaryColor, glowOpts);
  const secondaryMat = createToonMaterial(def.secondaryColor, glowOpts);
  const accentMat = createToonMaterial(def.accentColor, glowOpts);
  const darkInkMat = createToonMaterial('#1E1B18');
  const whiteMat = createToonMaterial('#FFFFFF');

  if (def.bodyKind === 'butterfly') {
    // Sculpted head + thorax + segmented striped abdomen
    const thorax = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.022, 0.055, 6, 10),
      darkInkMat,
    );
    thorax.rotation.x = Math.PI / 2;
    thorax.position.set(0, 0.004, 0.032);
    bodyPivot.add(thorax);

    const abdomen = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.017, 0.105, 6, 10),
      darkInkMat,
    );
    abdomen.rotation.x = Math.PI / 2;
    abdomen.position.set(0, -0.003, -0.045);
    bodyPivot.add(abdomen);

    for (const az of [-0.018, -0.046, -0.074]) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.0175, 0.0035, 5, 12),
        primaryMat,
      );
      band.position.set(0, -0.003, az);
      bodyPivot.add(band);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), darkInkMat);
    head.position.set(0, 0.008, 0.082);
    bodyPivot.add(head);
    addBugCatchlightEyes(bodyPivot, 0.017, 0.012, 0.088, 0.012, accentMat, whiteMat);

    // Curved clubbed butterfly antennae
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.009, 0.024, 0.095),
        new THREE.Vector3(side * 0.024, 0.058, 0.118),
        new THREE.Vector3(side * 0.038, 0.072, 0.132),
      ]);
      const ant = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 8, 0.0035, 5, false),
        darkInkMat,
      );
      const club = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), accentMat);
      club.position.set(side * 0.038, 0.072, 0.132);
      bodyPivot.add(ant, club);
    }

    // Sculpted ExtrudeGeometry forewings + scalloped hindwings with rim border & spots
    const foreShape = new THREE.Shape();
    foreShape.moveTo(0, 0.012);
    foreShape.bezierCurveTo(0.08, 0.125, 0.215, 0.145, 0.23, 0.045);
    foreShape.bezierCurveTo(0.225, -0.03, 0.135, -0.055, 0, -0.02);
    foreShape.closePath();

    const foreGeo = new THREE.ExtrudeGeometry(foreShape, {
      depth: 0.007,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
      curveSegments: 12,
    });
    foreGeo.translate(0, 0, -0.0035);
    foreGeo.rotateX(Math.PI / 2);

    const hindShape = new THREE.Shape();
    hindShape.moveTo(0, -0.01);
    hindShape.bezierCurveTo(0.115, -0.018, 0.175, -0.075, 0.138, -0.145);
    hindShape.bezierCurveTo(0.092, -0.175, 0.025, -0.135, 0, -0.055);
    hindShape.closePath();

    const hindGeo = new THREE.ExtrudeGeometry(hindShape, {
      depth: 0.006,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
      curveSegments: 10,
    });
    hindGeo.translate(0, 0, -0.003);
    hindGeo.rotateX(Math.PI / 2);

    const buildWing = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.016, 0.014, 0.022);

      const wingRoot = new THREE.Group();
      if (side < 0) wingRoot.scale.x = -1;

      const fore = new THREE.Mesh(foreGeo, primaryMat);
      const foreTrim = new THREE.Mesh(foreGeo, darkInkMat);
      foreTrim.scale.set(1.06, 0.55, 1.07);
      foreTrim.position.y = -0.0012;

      const hind = new THREE.Mesh(hindGeo, secondaryMat);
      const hindTrim = new THREE.Mesh(hindGeo, accentMat);
      hindTrim.scale.set(1.06, 0.55, 1.06);
      hindTrim.position.y = -0.0015;

      // Ornamental wing eyespots & veins
      const bigSpot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 10), accentMat);
      bigSpot.position.set(0.145, 0.002, -0.055);

      const innerDot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8), whiteMat);
      innerDot.position.set(0.145, 0.003, -0.055);

      const hindSpot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8), primaryMat);
      hindSpot.position.set(0.088, 0.002, 0.095);

      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.009, 0.005), darkInkMat);
      vein.position.set(0.082, 0.002, -0.028);
      vein.rotation.y = 0.25;

      wingRoot.add(foreTrim, fore, hindTrim, hind, bigSpot, innerDot, hindSpot, vein);
      pivot.add(wingRoot);
      bodyPivot.add(pivot);
      return pivot;
    };

    wingLeftPivot = buildWing(1);
    wingRightPivot = buildWing(-1);
  } else if (def.bodyKind === 'dragonfly') {
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), primaryMat);
    thorax.scale.set(0.92, 0.94, 1.32);
    thorax.position.set(0, 0.004, 0.044);
    bodyPivot.add(thorax);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 10), primaryMat);
    head.position.set(0, 0.006, 0.104);
    bodyPivot.add(head);
    addBugCatchlightEyes(bodyPivot, 0.022, 0.012, 0.114, 0.019, accentMat, whiteMat);

    // 5 segmented slender abdomen rings
    for (let s = 0; s < 5; s++) {
      const r = 0.0155 - s * 0.0018;
      const seg = new THREE.Mesh(
        new THREE.CapsuleGeometry(r, 0.036, 4, 8),
        s % 2 === 0 ? primaryMat : accentMat,
      );
      seg.rotation.x = Math.PI / 2;
      seg.position.set(0, -0.002, -0.012 - s * 0.044);
      bodyPivot.add(seg);
    }

    // Twin tail cerci tips
    for (const side of [-1, 1]) {
      const cercus = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.028, 5), darkInkMat);
      cercus.rotation.x = -Math.PI / 2;
      cercus.rotation.z = side * -0.22;
      cercus.position.set(side * 0.008, -0.002, -0.225);
      bodyPivot.add(cercus);
    }

    const wingMat = createToonMaterial(def.secondaryColor, {
      transparent: true,
      opacity: 0.78,
    });
    const wingBladeShape = new THREE.Shape();
    wingBladeShape.moveTo(0, 0.008);
    wingBladeShape.quadraticCurveTo(0.11, 0.034, 0.24, 0.016);
    wingBladeShape.quadraticCurveTo(0.255, 0, 0.22, -0.02);
    wingBladeShape.quadraticCurveTo(0.11, -0.028, 0, -0.008);
    wingBladeShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingBladeShape, {
      depth: 0.004,
      bevelEnabled: false,
      curveSegments: 10,
    });
    wingGeo.translate(0, 0, -0.002);
    wingGeo.rotateX(Math.PI / 2);

    const buildDragonWing = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.024, 0.022, 0.042);

      const wingRoot = new THREE.Group();
      if (side < 0) wingRoot.scale.x = -1;

      const fore = new THREE.Mesh(wingGeo, wingMat);
      fore.position.set(0, 0, -0.018);
      fore.rotation.y = 0.12;

      const hind = new THREE.Mesh(wingGeo, wingMat);
      hind.scale.set(0.88, 1, 0.92);
      hind.position.set(0, -0.004, 0.026);
      hind.rotation.y = -0.14;

      // Leading edge costal vein + tip pterostigma spot
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.006, 0.005), darkInkMat);
      vein.position.set(0.115, 0.002, -0.026);
      vein.rotation.y = 0.12;

      const tipMark = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.007, 0.008), accentMat);
      tipMark.position.set(0.205, 0.002, -0.012);

      wingRoot.add(fore, hind, vein, tipMark);
      pivot.add(wingRoot);
      bodyPivot.add(pivot);
      return pivot;
    };

    wingLeftPivot = buildDragonWing(1);
    wingRightPivot = buildDragonWing(-1);
    addJointedInsectLegs(bodyPivot, [0.055, 0.025, -0.005], 0.022, 0.045, darkInkMat);
  } else if (def.bodyKind === 'ladybug') {
    // Domed split elytra wing cases with central seam & pronotum white cheeks
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.096, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      primaryMat,
    );
    shell.scale.set(0.96, 0.86, 1.14);
    bodyPivot.add(shell);

    const suture = new THREE.Mesh(
      new THREE.TorusGeometry(0.097, 0.0045, 5, 18, Math.PI * 0.95),
      secondaryMat,
    );
    suture.rotation.y = Math.PI / 2;
    suture.scale.set(1.13, 0.87, 1.0);
    bodyPivot.add(suture);

    const belly = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.084, 0.024, 14),
      secondaryMat,
    );
    belly.scale.set(0.95, 1, 1.12);
    belly.position.y = -0.01;
    bodyPivot.add(belly);

    const pronotum = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), secondaryMat);
    pronotum.scale.set(1.12, 0.72, 0.82);
    pronotum.position.set(0, 0.018, 0.088);
    bodyPivot.add(pronotum);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), secondaryMat);
    head.position.set(0, 0.014, 0.118);
    bodyPivot.add(head);

    for (const side of [-1, 1]) {
      const cheekPatch = new THREE.Mesh(new THREE.SphereGeometry(0.018, 7, 6), whiteMat);
      cheekPatch.scale.set(0.85, 0.55, 1.0);
      cheekPatch.position.set(side * 0.036, 0.034, 0.092);
      const ant = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.025, 3, 5), secondaryMat);
      ant.position.set(side * 0.018, 0.024, 0.145);
      ant.rotation.x = 0.8;
      ant.rotation.z = side * -0.45;
      bodyPivot.add(cheekPatch, ant);
    }
    addBugCatchlightEyes(bodyPivot, 0.022, 0.024, 0.132, 0.011, darkInkMat, whiteMat);

    const spots: [number, number, number, number][] = [
      [-0.044, 0.068, 0.034, 0.018],
      [0.044, 0.068, 0.034, 0.018],
      [-0.058, 0.052, -0.022, 0.017],
      [0.058, 0.052, -0.022, 0.017],
      [-0.032, 0.064, -0.066, 0.015],
      [0.032, 0.064, -0.066, 0.015],
      [0, 0.082, 0.01, 0.016],
    ];
    for (const [sx, sy, sz, sr] of spots) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(sr, 8, 6), secondaryMat);
      sp.scale.set(1, 0.55, 1);
      sp.position.set(sx, sy, sz);
      bodyPivot.add(sp);
    }

    addJointedInsectLegs(bodyPivot, [-0.045, 0.0, 0.048], 0.068, 0.052, secondaryMat);
  } else if (def.bodyKind === 'beetle' || def.bodyKind === 'stag') {
    // Split glossy elytra abdomen + armored pronotum + head
    const carapace = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 12), primaryMat);
    carapace.scale.set(0.92, 0.66, 1.32);
    carapace.position.set(0, 0.024, -0.015);
    bodyPivot.add(carapace);

    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(0.099, 0.004, 5, 18, Math.PI * 0.92),
      secondaryMat,
    );
    seam.rotation.y = Math.PI / 2;
    seam.scale.set(1.31, 0.66, 1);
    seam.position.set(0, 0.024, -0.015);
    bodyPivot.add(seam);

    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), secondaryMat);
    thorax.scale.set(1.04, 0.72, 0.88);
    thorax.position.set(0, 0.024, 0.09);
    bodyPivot.add(thorax);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), secondaryMat);
    head.position.set(0, 0.022, 0.138);
    bodyPivot.add(head);

    addBugCatchlightEyes(bodyPivot, 0.032, 0.032, 0.15, 0.012, darkInkMat, whiteMat);

    // Segmented elbowed beetle antennae
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.024, 0.018, 0.165),
        new THREE.Vector3(side * 0.048, 0.022, 0.19),
        new THREE.Vector3(side * 0.058, 0.015, 0.215),
      ]);
      bodyPivot.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, 6, 0.004, 5, false),
          darkInkMat,
        ),
      );
    }

    if (def.bodyKind === 'stag') {
      // Sculpted serrated golden antler mandibles
      const jawShape = new THREE.Shape();
      jawShape.moveTo(0, 0);
      jawShape.quadraticCurveTo(0.042, 0.035, 0.032, 0.088);
      jawShape.lineTo(0.016, 0.078);
      jawShape.lineTo(0.012, 0.105);
      jawShape.lineTo(0.0, 0.128);
      jawShape.quadraticCurveTo(-0.018, 0.09, -0.005, 0.058);
      jawShape.lineTo(0.008, 0.045);
      jawShape.quadraticCurveTo(0.012, 0.018, -0.012, 0);
      jawShape.closePath();

      const jawGeo = new THREE.ExtrudeGeometry(jawShape, {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.002,
        bevelSegments: 1,
      });
      jawGeo.translate(0, 0, -0.006);
      jawGeo.rotateX(Math.PI / 2);

      for (const side of [-1, 1]) {
        const jaw = new THREE.Mesh(jawGeo, accentMat);
        jaw.position.set(side * 0.02, 0.024, 0.165);
        jaw.rotation.y = side * -0.14;
        if (side < 0) jaw.scale.x = -1;
        bodyPivot.add(jaw);
      }
    } else {
      // Curved rhino horn + dorsal specular sheen + optional jewel collar
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.032, 0.16),
        new THREE.Vector3(0, 0.056, 0.202),
        new THREE.Vector3(0, 0.095, 0.212),
      ]);
      const horn = new THREE.Mesh(
        new THREE.TubeGeometry(hornCurve, 10, 0.011, 7, false),
        accentMat,
      );
      const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.026, 7), accentMat);
      hornTip.position.set(0, 0.102, 0.212);
      bodyPivot.add(horn, hornTip);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), accentMat);
      shine.scale.set(1.3, 0.35, 2.3);
      shine.position.set(0, 0.088, -0.015);
      bodyPivot.add(shine);
    }

    addJointedInsectLegs(bodyPivot, [-0.065, 0.0, 0.068], 0.072, 0.064, darkInkMat);
  } else if (def.bodyKind === 'cicada') {
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), primaryMat);
    thorax.scale.set(1.06, 0.88, 1.18);
    thorax.position.set(0, 0.026, 0.045);
    bodyPivot.add(thorax);

    const abdomen = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.135, 10), accentMat);
    abdomen.rotation.x = -Math.PI * 0.5;
    abdomen.position.set(0, 0.022, -0.045);
    bodyPivot.add(abdomen);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), primaryMat);
    head.scale.set(1.18, 0.82, 0.8);
    head.position.set(0, 0.026, 0.098);
    bodyPivot.add(head);

    addBugCatchlightEyes(bodyPivot, 0.042, 0.032, 0.102, 0.016, accentMat, whiteMat);

    const wingMat = createToonMaterial(def.secondaryColor, {
      transparent: true,
      opacity: 0.8,
    });
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.058, -0.055, 0.042, -0.17);
    wingShape.quadraticCurveTo(0.012, -0.21, -0.018, -0.145);
    wingShape.quadraticCurveTo(-0.025, -0.065, 0, 0);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.005,
      bevelEnabled: false,
      curveSegments: 10,
    });
    wingGeo.translate(0, 0, -0.0025);
    wingGeo.rotateX(Math.PI / 2);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, wingMat);
      wing.position.set(side * 0.038, 0.045, 0.045);
      wing.rotation.set(0.08, side * -0.14, side * -0.52);
      if (side < 0) wing.scale.x = -1;
      bodyPivot.add(wing);
    }

    addJointedInsectLegs(bodyPivot, [-0.025, 0.015, 0.055], 0.035, 0.048, darkInkMat);
  } else if (def.bodyKind === 'firefly') {
    const pronotum = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), accentMat);
    pronotum.scale.set(1.05, 0.72, 0.95);
    pronotum.position.set(0, 0.014, 0.062);
    bodyPivot.add(pronotum);

    const thorax = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.068, 6, 10), primaryMat);
    thorax.rotation.x = Math.PI / 2;
    thorax.position.set(0, 0.006, 0.016);
    bodyPivot.add(thorax);

    const lanternMat = createToonMaterial(def.secondaryColor, {
      emissive: def.accentColor,
      emissiveIntensity: 0.95,
    });
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), lanternMat);
    lantern.scale.set(0.96, 0.88, 1.32);
    lantern.position.set(0, -0.002, -0.054);
    bodyPivot.add(lantern);

    const glowMat = new THREE.MeshBasicMaterial({
      color: def.secondaryColor,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), glowMat);
    halo.position.copy(lantern.position);
    bodyPivot.add(halo);

    addBugCatchlightEyes(bodyPivot, 0.018, 0.014, 0.084, 0.01, darkInkMat, whiteMat);

    const wingMat = createToonMaterial('#F8FAFC', {
      transparent: true,
      opacity: 0.76,
    });
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.008);
    wingShape.quadraticCurveTo(0.072, 0.025, 0.132, 0.004);
    wingShape.quadraticCurveTo(0.11, -0.026, 0, -0.012);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.004, bevelEnabled: false });
    wingGeo.translate(0, 0, -0.002);
    wingGeo.rotateX(Math.PI / 2);

    const buildFireflyWing = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.018, 0.026, 0.032);
      const blade = new THREE.Mesh(wingGeo, wingMat);
      if (side < 0) blade.scale.x = -1;
      pivot.add(blade);
      bodyPivot.add(pivot);
      return pivot;
    };
    wingLeftPivot = buildFireflyWing(1);
    wingRightPivot = buildFireflyWing(-1);
  } else {
    // Cute stylized chibi pond frog (with golden crown if bug_golden_frog!)
    const isRoyal = def.id === 'bug_golden_frog';

    const torsoPts = [
      new THREE.Vector2(0.001, -0.015),
      new THREE.Vector2(0.068, -0.01),
      new THREE.Vector2(0.112, 0.02),
      new THREE.Vector2(0.118, 0.075),
      new THREE.Vector2(0.088, 0.125),
      new THREE.Vector2(0.001, 0.145),
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 20);
    torsoGeo.computeVertexNormals();
    const torso = new THREE.Mesh(torsoGeo, primaryMat);
    torso.scale.set(1.08, 1.0, 1.18);
    torso.position.set(0, 0.025, 0);
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 10), secondaryMat);
    belly.scale.set(0.95, 0.70, 0.94);
    belly.position.set(0, 0.068, 0.064);
    bodyPivot.add(belly);

    // Wide cute smiling mouth ridge
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.054, 0.0065, 6, 14, Math.PI * 0.78),
      accentMat,
    );
    smile.rotation.x = Math.PI * 0.62;
    smile.rotation.z = Math.PI * 1.11;
    smile.position.set(0, 0.095, 0.112);
    bodyPivot.add(smile);

    for (const side of [-1, 1]) {
      const eyeDome = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), primaryMat);
      eyeDome.position.set(side * 0.062, 0.162, 0.068);
      bodyPivot.add(eyeDome);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), whiteMat);
      sclera.position.set(side * 0.065, 0.166, 0.09);
      bodyPivot.add(sclera);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), darkInkMat);
      pupil.position.set(side * 0.067, 0.166, 0.114);
      bodyPivot.add(pupil);

      const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 6), whiteMat);
      catchlight.position.set(side * 0.074, 0.176, 0.128);
      bodyPivot.add(catchlight);

      const blush = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 8, 6),
        createToonMaterial('#FB7185'),
      );
      blush.scale.set(1.15, 0.65, 0.45);
      blush.position.set(side * 0.088, 0.104, 0.096);
      bodyPivot.add(blush);

      // Folded muscular hind thigh + webbed 3-toe foot
      const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), accentMat);
      thigh.scale.set(0.76, 0.82, 1.38);
      thigh.position.set(side * 0.114, 0.048, -0.052);
      thigh.rotation.y = side * 0.25;
      bodyPivot.add(thigh);

      const footPad = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), primaryMat);
      footPad.scale.set(1.15, 0.28, 1.45);
      footPad.position.set(side * 0.122, 0.012, -0.015);
      bodyPivot.add(footPad);

      const frontArm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 0.062, 5, 8),
        primaryMat,
      );
      frontArm.position.set(side * 0.08, 0.044, 0.084);
      frontArm.rotation.x = -0.35;
      frontArm.rotation.z = side * -0.18;
      bodyPivot.add(frontArm);

      const handPad = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), accentMat);
      handPad.scale.set(1.1, 0.32, 1.25);
      handPad.position.set(side * 0.088, 0.012, 0.108);
      bodyPivot.add(handPad);
    }

    if (isRoyal) {
      const crownMat = createToonMaterial('#FDE047');
      const crownBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.028, 0.024, 10),
        crownMat,
      );
      crownBase.position.set(0, 0.182, 0.045);
      bodyPivot.add(crownBase);
      for (let c = 0; c < 4; c++) {
        const a = (c / 4) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.024, 5), crownMat);
        spire.position.set(Math.cos(a) * 0.024, 0.202, 0.045 + Math.sin(a) * 0.024);
        bodyPivot.add(spire);
      }
    }
  }

  if (def.glowColor) {
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 10, 8),
      new THREE.MeshBasicMaterial({
        color: def.glowColor,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    aura.position.set(0, 0.02, 0);
    bodyPivot.add(aura);
  }

  group.scale.setScalar(def.scale);
  return { group, bodyPivot, wingLeftPivot, wingRightPivot };
}

export function buildBugStaticMesh(bugId: string): THREE.Group {
  return buildBug3DMesh(bugId).group;
}
