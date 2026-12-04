import * as THREE from 'three';
import { createToonMaterial } from '../../engine/materials';
import { getSeaDef } from './seaCatalog';

export interface SeaRigHandle {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  tail?: THREE.Object3D;
  tentacles?: THREE.Object3D[];
  topShell?: THREE.Object3D;
  bell?: THREE.Object3D;
}

function addCuteEyes(
  parent: THREE.Object3D,
  eyeSep: number,
  y: number,
  z: number,
  radius = 0.036,
) {
  const eyeMat = createToonMaterial('#17202A');
  const shineMat = createToonMaterial('#FFFFFF', {
    emissive: '#FFFFFF',
    emissiveIntensity: 0.35,
  });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6), eyeMat);
    eye.position.set(side * eyeSep, y, z);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.38, 6, 4), shineMat);
    shine.position.set(side * eyeSep + radius * 0.22, y + radius * 0.25, z + radius * 0.72);
    parent.add(eye, shine);
  }
}

export function buildSea3DMesh(seaId: string): SeaRigHandle {
  const def = getSeaDef(seaId);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  let leftWing: THREE.Object3D | undefined;
  let rightWing: THREE.Object3D | undefined;
  let tail: THREE.Object3D | undefined;
  let tentacles: THREE.Object3D[] | undefined;
  let topShell: THREE.Object3D | undefined;
  let bell: THREE.Object3D | undefined;

  switch (def.id) {
    case 'sea_turtle': {
      const shellMat = createToonMaterial('#22B573');
      const shellScuteMat = createToonMaterial('#34D399');
      const shellRimMat = createToonMaterial('#FBBF24');
      const skinMat = createToonMaterial('#6EE7B7');
      const bellyMat = createToonMaterial('#FEF3C7');

      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), shellMat);
      shell.scale.set(1.02, 0.56, 1.24);
      shell.position.y = 0.04;
      for (const [sx, sy, sz] of [
        [0, 0.16, 0.06],
        [0, 0.14, -0.14],
        [-0.12, 0.13, -0.02],
        [0.12, 0.13, -0.02],
      ] as [number, number, number][]) {
        const scute = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.04, 6), shellScuteMat);
        scute.position.set(sx, sy, sz);
        bodyGroup.add(scute);
      }
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.036, 6, 16), shellRimMat);
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(1.0, 1.22, 1);
      rim.position.y = -0.01;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bellyMat);
      belly.scale.set(0.95, 0.24, 1.15);
      belly.position.y = -0.05;

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), skinMat);
      head.scale.set(0.95, 0.86, 1.18);
      head.position.set(0, 0.04, 0.39);
      addCuteEyes(head, 0.068, 0.025, 0.085, 0.022);

      const flipperGeo = new THREE.SphereGeometry(0.12, 8, 6);
      flipperGeo.scale(1.65, 0.22, 0.72);
      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.22, -0.02, 0.14);
      const lw = new THREE.Mesh(flipperGeo, skinMat);
      lw.position.set(-0.14, 0, -0.04);
      lw.rotation.y = 0.35;
      lwPivot.add(lw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.22, -0.02, 0.14);
      const rw = new THREE.Mesh(flipperGeo, skinMat);
      rw.position.set(0.14, 0, -0.04);
      rw.rotation.y = -0.35;
      rwPivot.add(rw);

      for (const side of [-1, 1]) {
        const rear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6), skinMat);
        rear.scale.set(0.85, 0.24, 1.4);
        rear.position.set(side * 0.16, -0.04, -0.32);
        rear.rotation.y = side * -0.4;
        bodyGroup.add(rear);
      }

      bodyGroup.add(shell, rim, belly, head, lwPivot, rwPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      break;
    }

    case 'sea_manta': {
      const topMat = createToonMaterial('#0EA5E9');
      const bellyMat = createToonMaterial('#F0FDFA');
      const stripeMat = createToonMaterial('#67E8F9', {
        emissive: '#22D3EE',
        emissiveIntensity: 0.35,
      });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), topMat);
      torso.scale.set(1.15, 0.32, 1.4);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), bellyMat);
      belly.scale.set(1.08, 0.2, 1.32);
      belly.position.y = -0.04;

      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0.22);
      wingShape.quadraticCurveTo(0.42, 0.26, 0.68, -0.06);
      wingShape.quadraticCurveTo(0.32, -0.22, 0, -0.24);
      wingShape.closePath();
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      });
      wingGeo.rotateX(Math.PI / 2);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.14, 0.02, 0);
      const rw = new THREE.Mesh(wingGeo, topMat);
      const rStripe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), stripeMat);
      rStripe.scale.set(2.4, 0.28, 0.6);
      rStripe.position.set(0.24, 0.022, 0.04);
      rwPivot.add(rw, rStripe);

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.14, 0.02, 0);
      const lw = new THREE.Mesh(wingGeo, topMat);
      lw.scale.x = -1;
      const lStripe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), stripeMat);
      lStripe.scale.set(2.4, 0.28, 0.6);
      lStripe.position.set(-0.24, 0.022, 0.04);
      lwPivot.add(lw, lStripe);

      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 6), topMat);
        horn.rotation.x = Math.PI / 2;
        horn.position.set(side * 0.12, 0.01, 0.34);
        bodyGroup.add(horn);
      }
      addCuteEyes(bodyGroup, 0.15, 0.03, 0.24, 0.024);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.3);
      const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.48, 6), topMat);
      tailMesh.rotation.x = -Math.PI / 2;
      tailMesh.position.z = -0.22;
      tailPivot.add(tailMesh);

      bodyGroup.add(torso, belly, lwPivot, rwPivot, tailPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_jelly_moon':
    case 'sea_jelly_coral': {
      const isCoral = def.id === 'sea_jelly_coral';
      const bellMat = createToonMaterial(isCoral ? '#F472B6' : '#7DD3FC', {
        transparent: true,
        opacity: 0.84,
        emissive: isCoral ? '#EC4899' : '#38BDF8',
        emissiveIntensity: isCoral ? 0.55 : 0.32,
      });
      const coreMat = createToonMaterial(isCoral ? '#FEF08A' : '#E0F2FE', {
        emissive: isCoral ? '#FACC15' : '#BAE6FD',
        emissiveIntensity: 0.55,
      });
      const tentMat = createToonMaterial(isCoral ? '#FB7185' : '#BAE6FD', {
        transparent: true,
        opacity: 0.8,
        emissive: isCoral ? '#F43F5E' : '#38BDF8',
        emissiveIntensity: 0.35,
      });

      const bellPivot = new THREE.Group();
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        bellMat,
      );
      dome.scale.set(1.05, 0.86, 1.05);
      const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), coreMat);
      innerCore.position.y = 0.04;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 6, 16), coreMat);
      rim.rotation.x = Math.PI / 2;
      bellPivot.add(dome, innerCore, rim);
      addCuteEyes(bellPivot, 0.075, 0.07, 0.21, 0.02);

      const tList: THREE.Object3D[] = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const tp = new THREE.Group();
        tp.position.set(Math.cos(ang) * 0.12, -0.02, Math.sin(ang) * 0.12);
        const strand = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.016, 0.34 + (i % 2) * 0.08, 4, 6),
          tentMat,
        );
        strand.position.y = -0.18;
        tp.add(strand);
        bellPivot.add(tp);
        tList.push(tp);
      }

      bodyGroup.add(bellPivot);
      bell = bellPivot;
      tentacles = tList;
      break;
    }

    case 'sea_seahorse': {
      const goldMat = createToonMaterial('#FBBF24', {
        emissive: '#F59E0B',
        emissiveIntensity: 0.25,
      });
      const bellyMat = createToonMaterial('#FEF3C7');
      const finMat = createToonMaterial('#FDE047', {
        transparent: true,
        opacity: 0.88,
      });

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldMat);
      head.position.set(0, 0.22, 0.04);
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.13, 8), goldMat);
      snout.rotation.x = Math.PI / 2 - 0.18;
      snout.position.set(0, 0.2, 0.14);
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 6), finMat);
      crest.position.set(0, 0.34, 0.01);
      addCuteEyes(head, 0.078, 0.018, 0.04, 0.022);

      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldMat);
      chest.scale.set(0.86, 1.38, 0.96);
      chest.position.set(0, 0.03, 0.02);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), bellyMat);
      belly.scale.set(0.82, 1.25, 0.8);
      belly.position.set(0, 0.03, 0.065);

      const finPivot = new THREE.Group();
      finPivot.position.set(0, 0.04, -0.09);
      const backFin = new THREE.Mesh(new THREE.CircleGeometry(0.085, 8), finMat);
      backFin.rotation.y = Math.PI / 2;
      finPivot.add(backFin);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, -0.14, 0);
      const tailCurl = new THREE.Mesh(
        new THREE.TorusGeometry(0.072, 0.028, 6, 12, Math.PI * 1.45),
        goldMat,
      );
      tailCurl.rotation.y = Math.PI / 2;
      tailCurl.position.set(0, -0.06, 0.03);
      tailPivot.add(tailCurl);

      bodyGroup.add(head, snout, crest, chest, belly, finPivot, tailPivot);
      leftWing = finPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_nautilus': {
      const shellMat = createToonMaterial('#FFF7ED');
      const stripeMat = createToonMaterial('#EA580C');
      const hoodMat = createToonMaterial('#FDBA74');
      const tentMat = createToonMaterial('#FB923C');

      const shell = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.095, 10, 18), shellMat);
      shell.rotation.y = Math.PI / 2;
      shell.position.set(0, 0.04, -0.03);
      const centerPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 12), stripeMat);
      centerPlug.rotation.z = Math.PI / 2;
      centerPlug.position.set(0, 0.04, -0.03);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 1.65 - 0.5;
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.042), stripeMat);
        band.position.set(0, 0.04 + Math.sin(ang) * 0.17, -0.03 + Math.cos(ang) * 0.17);
        band.rotation.x = -ang;
        bodyGroup.add(band);
      }

      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), hoodMat);
      hood.scale.set(1.0, 0.72, 1.15);
      hood.position.set(0, 0.08, 0.16);
      addCuteEyes(hood, 0.085, -0.02, 0.02, 0.024);

      const tList: THREE.Object3D[] = [];
      for (let i = 0; i < 5; i++) {
        const tp = new THREE.Group();
        tp.position.set((i - 2) * 0.032, -0.01, 0.21);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.15, 5), tentMat);
        cone.rotation.x = Math.PI / 2 + 0.15;
        cone.position.z = 0.07;
        tp.add(cone);
        bodyGroup.add(tp);
        tList.push(tp);
      }

      bodyGroup.add(shell, centerPlug, hood);
      tentacles = tList;
      break;
    }

    case 'sea_eel': {
      const bodyMat = createToonMaterial('#2563EB');
      const finMat = createToonMaterial('#FACC15', {
        emissive: '#EAB308',
        emissiveIntensity: 0.3,
      });

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), bodyMat);
      head.scale.set(0.86, 0.84, 1.45);
      head.position.set(0, 0, 0.24);
      addCuteEyes(head, 0.056, 0.024, 0.05, 0.02);

      const segs: THREE.Object3D[] = [];
      for (let i = 0; i < 5; i++) {
        const sp = new THREE.Group();
        sp.position.set(0, 0, 0.14 - i * 0.13);
        const r = Math.max(0.026, 0.068 - i * 0.008);
        const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), bodyMat);
        seg.scale.set(0.82, 0.92, 1.65);
        const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.075, 0.12), finMat);
        dorsal.position.y = r + 0.025;
        sp.add(seg, dorsal);
        bodyGroup.add(sp);
        segs.push(sp);
      }

      bodyGroup.add(head);
      tentacles = segs;
      break;
    }

    case 'sea_starfish': {
      const starMat = createToonMaterial('#FB7185');
      const dotMat = createToonMaterial('#FFF1F2');
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), starMat);
      center.scale.set(1.12, 0.48, 1.12);
      bodyGroup.add(center);

      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 6, 8), starMat);
        arm.rotation.z = -Math.PI / 2;
        arm.rotation.y = ang;
        arm.scale.set(1, 1, 0.56);
        arm.position.set(Math.cos(ang) * 0.14, 0, -Math.sin(ang) * 0.14);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), dotMat);
        dot.position.set(Math.cos(ang) * 0.14, 0.04, -Math.sin(ang) * 0.14);
        bodyGroup.add(arm, dot);
      }
      addCuteEyes(bodyGroup, 0.042, 0.052, 0.052, 0.018);
      break;
    }

    case 'sea_urchin': {
      const coreMat = createToonMaterial('#7E22CE');
      const spineMat = createToonMaterial('#C084FC');
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), coreMat);
      core.scale.set(1.1, 0.78, 1.1);
      bodyGroup.add(core);
      for (let i = 0; i < 16; i++) {
        const phi = Math.acos(1 - ((i + 0.5) / 16) * 1.15);
        const theta = i * 2.39996;
        const dir = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta),
        ).normalize();
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.18, 5), spineMat);
        spine.position.copy(dir).multiplyScalar(0.18);
        spine.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        bodyGroup.add(spine);
      }
      addCuteEyes(bodyGroup, 0.055, 0.025, 0.14, 0.02);
      break;
    }

    case 'sea_hermit': {
      const shellMat = createToonMaterial('#FDBA74');
      const shellStripeMat = createToonMaterial('#FB7185');
      const crabMat = createToonMaterial('#F97316');

      const shell = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 10), shellMat);
      shell.rotation.x = -Math.PI * 0.34;
      shell.position.set(0, 0.14, -0.06);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.026, 6, 12), shellStripeMat);
      ring.rotation.x = Math.PI * 0.16;
      ring.position.set(0, 0.09, 0.01);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), crabMat);
      head.position.set(0, 0.05, 0.1);
      addCuteEyes(head, 0.052, 0.05, 0.06, 0.022);

      const clawGeo = new THREE.SphereGeometry(0.052, 7, 6);
      for (const side of [-1, 1]) {
        const claw = new THREE.Mesh(clawGeo, crabMat);
        claw.scale.set(0.9, 0.72, 1.35);
        claw.position.set(side * 0.12, 0.03, 0.19);
        const leg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.09, 4, 5), crabMat);
        leg1.rotation.z = side * 0.9;
        leg1.position.set(side * 0.14, 0.01, 0.06);
        bodyGroup.add(claw, leg1);
      }

      bodyGroup.add(shell, ring, head);
      break;
    }

    case 'sea_nudibranch': {
      const bodyMat = createToonMaterial('#06B6D4', {
        emissive: '#0891B2',
        emissiveIntensity: 0.25,
      });
      const frillMat = createToonMaterial('#FB923C', {
        emissive: '#F97316',
        emissiveIntensity: 0.32,
      });
      const gillMat = createToonMaterial('#FDE047');

      const slug = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.24, 6, 10), bodyMat);
      slug.rotation.x = Math.PI / 2;
      slug.scale.set(1.1, 1, 0.72);
      const skirt = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.026, 6, 16), frillMat);
      skirt.rotation.x = Math.PI / 2;
      skirt.scale.set(0.95, 1.68, 1);
      skirt.position.y = -0.02;

      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 6), frillMat);
        horn.position.set(side * 0.045, 0.09, 0.14);
        horn.rotation.x = 0.25;
        bodyGroup.add(horn);
      }
      const gill = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), gillMat);
      gill.position.set(0, 0.09, -0.1);
      addCuteEyes(bodyGroup, 0.048, 0.035, 0.19, 0.018);

      bodyGroup.add(slug, skirt, gill);
      break;
    }

    case 'sea_pearl_clam': {
      const shellMat = createToonMaterial('#FFFDF7');
      const lipMat = createToonMaterial('#2DD4BF', {
        emissive: '#14B8A6',
        emissiveIntensity: 0.32,
      });
      const pearlMat = createToonMaterial('#FFFBEB', {
        emissive: '#FEF3C7',
        emissiveIntensity: 0.75,
      });

      const bottomValve = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), shellMat);
      bottomValve.scale.set(1.25, 0.42, 0.96);
      bottomValve.position.y = -0.04;

      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 16), lipMat);
      lip.rotation.x = Math.PI / 2;
      lip.scale.set(1.22, 0.92, 1);
      lip.position.y = 0.02;

      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), pearlMat);
      pearl.position.set(0, 0.06, 0.02);

      const topHinge = new THREE.Group();
      topHinge.position.set(0, 0.02, -0.2);
      const upperValve = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), shellMat);
      upperValve.scale.set(1.25, 0.4, 0.96);
      upperValve.position.set(0, 0.06, 0.2);
      topHinge.add(upperValve);
      topHinge.rotation.x = -0.52;

      bodyGroup.add(bottomValve, lip, pearl, topHinge);
      topShell = topHinge;
      break;
    }

    case 'sea_lobster': {
      const shellMat = createToonMaterial('#EF4444');
      const stripeMat = createToonMaterial('#FBBF24');

      const thorax = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 8), shellMat);
      thorax.rotation.x = Math.PI / 2;
      thorax.scale.set(1.05, 1, 0.78);
      addCuteEyes(thorax, 0.055, 0.16, -0.04, 0.022);

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.13, 0.02, 0.15);
      const lClaw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), shellMat);
      lClaw.scale.set(0.85, 0.65, 1.55);
      lClaw.position.set(-0.04, 0, 0.12);
      lwPivot.add(lClaw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.13, 0.02, 0.15);
      const rClaw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), shellMat);
      rClaw.scale.set(0.85, 0.65, 1.55);
      rClaw.position.set(0.04, 0, 0.12);
      rwPivot.add(rClaw);

      for (const side of [-1, 1]) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.004, 0.34, 5), stripeMat);
        ant.rotation.x = Math.PI / 2 - 0.3;
        ant.rotation.z = side * -0.35;
        ant.position.set(side * 0.08, 0.06, 0.28);
        bodyGroup.add(ant);
      }

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.18);
      const fan = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.14), stripeMat);
      fan.position.z = -0.07;
      tailPivot.add(fan);

      bodyGroup.add(thorax, lwPivot, rwPivot, tailPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_clown_reef': {
      const orangeMat = createToonMaterial('#FF6B2C');
      const bandMat = createToonMaterial('#FFFDF8');
      const tipMat = createToonMaterial('#1E293B');

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), orangeMat);
      body.scale.set(0.68, 0.92, 1.48);
      for (const [bz, sc] of [
        [0.09, 0.88],
        [-0.02, 1.0],
        [-0.12, 0.72],
      ] as [number, number][]) {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.1 * sc, 0.022, 6, 16), bandMat);
        stripe.scale.set(0.7, 0.94, 1);
        stripe.position.z = bz;
        bodyGroup.add(stripe);
      }
      const dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), orangeMat);
      dorsal.scale.set(0.24, 0.8, 1.35);
      dorsal.position.set(0, 0.13, -0.02);

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.09, -0.01, 0.04);
      const lw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), orangeMat);
      lw.scale.set(1.2, 0.25, 0.9);
      lw.position.x = -0.04;
      lwPivot.add(lw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.09, -0.01, 0.04);
      const rw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), orangeMat);
      rw.scale.set(1.2, 0.25, 0.9);
      rw.position.x = 0.04;
      rwPivot.add(rw);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.2);
      const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.13, 6), orangeMat);
      tailFin.rotation.x = Math.PI / 2;
      tailFin.scale.set(0.28, 1, 1);
      tailFin.position.z = -0.06;
      const tailEdge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.02), tipMat);
      tailEdge.position.z = -0.12;
      tailPivot.add(tailFin, tailEdge);

      addCuteEyes(bodyGroup, 0.064, 0.028, 0.16, 0.022);
      bodyGroup.add(body, dorsal, lwPivot, rwPivot, tailPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_angelfish': {
      const goldMat = createToonMaterial('#FACC15');
      const blueMat = createToonMaterial('#0284C7');
      const skyMat = createToonMaterial('#38BDF8', {
        emissive: '#0EA5E9',
        emissiveIntensity: 0.22,
      });

      const disc = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), goldMat);
      disc.scale.set(0.42, 1.18, 1.26);
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), blueMat);
      mask.scale.set(0.65, 0.9, 1.0);
      mask.position.set(0, 0.02, 0.14);

      const topSail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 6), skyMat);
      topSail.scale.set(0.25, 1, 1.25);
      topSail.position.set(0, 0.23, -0.06);
      topSail.rotation.x = -0.45;
      const botSail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 6), blueMat);
      botSail.scale.set(0.25, 1, 1.2);
      botSail.position.set(0, -0.22, -0.06);
      botSail.rotation.x = Math.PI + 0.45;

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.22);
      const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.15, 6), goldMat);
      tailFin.rotation.x = Math.PI / 2;
      tailFin.scale.set(0.25, 1, 1);
      tailFin.position.z = -0.06;
      tailPivot.add(tailFin);

      addCuteEyes(bodyGroup, 0.06, 0.04, 0.18, 0.022);
      bodyGroup.add(disc, mask, topSail, botSail, tailPivot);
      tail = tailPivot;
      break;
    }

    case 'sea_puffer_reef': {
      const bodyMat = createToonMaterial('#FDE047');
      const bellyMat = createToonMaterial('#FFFBEB');
      const spikeMat = createToonMaterial('#D97706');

      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), bodyMat);
      sphere.scale.set(1.02, 0.95, 1.12);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), bellyMat);
      belly.position.set(0, -0.05, 0.03);
      for (let i = 0; i < 12; i++) {
        const phi = Math.acos(1 - ((i + 0.5) / 12) * 1.4);
        const theta = i * 2.4;
        const dir = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta),
        ).normalize();
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 5), spikeMat);
        spike.position.copy(dir).multiplyScalar(0.18);
        spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        bodyGroup.add(spike);
      }

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.17, 0, 0.03);
      const lw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), bellyMat);
      lw.scale.set(1.3, 0.25, 0.9);
      lw.position.x = -0.04;
      lwPivot.add(lw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.17, 0, 0.03);
      const rw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), bellyMat);
      rw.scale.set(1.3, 0.25, 0.9);
      rw.position.x = 0.04;
      rwPivot.add(rw);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.2);
      const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.11, 6), spikeMat);
      tailFin.rotation.x = Math.PI / 2;
      tailFin.scale.set(0.28, 1, 1);
      tailFin.position.z = -0.05;
      tailPivot.add(tailFin);

      addCuteEyes(bodyGroup, 0.092, 0.05, 0.16, 0.025);
      bodyGroup.add(sphere, belly, lwPivot, rwPivot, tailPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_crab_coral': {
      const redMat = createToonMaterial('#F43F5E');
      const orangeMat = createToonMaterial('#FB923C');
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), redMat);
      shell.scale.set(1.26, 0.56, 0.98);
      shell.position.y = 0.05;

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.19, 0.05, 0.12);
      const lClaw = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 6), orangeMat);
      lClaw.scale.set(0.95, 0.72, 1.35);
      lClaw.position.set(-0.04, 0.02, 0.08);
      lwPivot.add(lClaw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.19, 0.05, 0.12);
      const rClaw = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 6), orangeMat);
      rClaw.scale.set(0.95, 0.72, 1.35);
      rClaw.position.set(0.04, 0.02, 0.08);
      rwPivot.add(rClaw);

      for (const side of [-1, 1]) {
        for (let l = 0; l < 3; l++) {
          const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.11, 4, 5), redMat);
          leg.rotation.z = side * 1.05;
          leg.position.set(side * 0.21, 0.01, -0.07 + l * 0.065);
          bodyGroup.add(leg);
        }
      }
      addCuteEyes(bodyGroup, 0.078, 0.12, 0.14, 0.024);
      bodyGroup.add(shell, lwPivot, rwPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      break;
    }

    case 'sea_dolphin_ocean': {
      const skinMat = createToonMaterial('#38BDF8');
      const bellyMat = createToonMaterial('#F0F9FF');
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), skinMat);
      body.scale.set(0.84, 0.92, 2.25);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), bellyMat);
      belly.scale.set(0.76, 0.56, 1.9);
      belly.position.set(0, -0.065, 0.02);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.2, 8), skinMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.02, 0.44);
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), skinMat);
      dorsal.scale.set(0.28, 1, 1.25);
      dorsal.rotation.x = -0.38;
      dorsal.position.set(0, 0.2, -0.04);

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.13, -0.04, 0.08);
      const lw = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), skinMat);
      lw.scale.set(1.6, 0.22, 0.72);
      lw.position.set(-0.08, 0, -0.02);
      lwPivot.add(lw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.13, -0.04, 0.08);
      const rw = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), skinMat);
      rw.scale.set(1.6, 0.22, 0.72);
      rw.position.set(0.08, 0, -0.02);
      rwPivot.add(rw);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.38);
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.028, 0.14), skinMat);
      fluke.position.z = -0.08;
      tailPivot.add(fluke);

      addCuteEyes(bodyGroup, 0.095, 0.04, 0.26, 0.024);
      bodyGroup.add(body, belly, snout, dorsal, lwPivot, rwPivot, tailPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_whale_shark': {
      const topMat = createToonMaterial('#0369A1');
      const bellyMat = createToonMaterial('#F0F9FF');
      const spotMat = createToonMaterial('#E0F2FE', {
        emissive: '#BAE6FD',
        emissiveIntensity: 0.22,
      });

      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.56, 8, 14), topMat);
      body.rotation.x = Math.PI / 2;
      body.scale.set(1.06, 1, 0.82);
      const mouthHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.26), topMat);
      mouthHead.position.set(0, -0.01, 0.38);
      const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 6, 12), bellyMat);
      belly.rotation.x = Math.PI / 2;
      belly.scale.set(0.95, 1, 0.45);
      belly.position.set(0, -0.1, 0);

      for (const [sx, sy, sz] of [
        [-0.14, 0.16, 0.2],
        [0.14, 0.16, 0.18],
        [0, 0.19, 0.04],
        [-0.16, 0.14, -0.08],
        [0.16, 0.14, -0.1],
        [0, 0.17, -0.22],
      ] as [number, number, number][]) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 5), spotMat);
        sp.scale.set(1, 0.5, 1);
        sp.position.set(sx, sy, sz);
        bodyGroup.add(sp);
      }

      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 6), topMat);
      dorsal.scale.set(0.28, 1, 1.3);
      dorsal.rotation.x = -0.35;
      dorsal.position.set(0, 0.26, -0.05);

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.22, -0.06, 0.14);
      const lw = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), topMat);
      lw.scale.set(1.85, 0.2, 0.8);
      lw.position.set(-0.14, 0, -0.04);
      lwPivot.add(lw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.22, -0.06, 0.14);
      const rw = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), topMat);
      rw.scale.set(1.85, 0.2, 0.8);
      rw.position.set(0.14, 0, -0.04);
      rwPivot.add(rw);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.02, -0.46);
      const tailUp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), topMat);
      tailUp.scale.set(0.24, 1, 0.85);
      tailUp.rotation.x = -0.68;
      tailUp.position.set(0, 0.1, -0.12);
      const tailDown = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), topMat);
      tailDown.scale.set(0.24, 1, 0.85);
      tailDown.rotation.x = Math.PI + 0.65;
      tailDown.position.set(0, -0.08, -0.1);
      tailPivot.add(tailUp, tailDown);

      addCuteEyes(bodyGroup, 0.19, 0.03, 0.44, 0.028);
      bodyGroup.add(body, mouthHead, belly, dorsal, lwPivot, rwPivot, tailPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_sperm_whale': {
      const whaleMat = createToonMaterial('#475569');
      const lightMat = createToonMaterial('#94A3B8');
      const bellyMat = createToonMaterial('#CBD5E1');

      // Iconic big blocky sperm whale head + tapered torso
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.62), whaleMat);
      head.position.set(0, 0.03, 0.26);
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), lightMat);
      brow.scale.set(0.96, 0.92, 1.35);
      brow.position.set(0, 0.04, 0.28);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.46), bellyMat);
      jaw.position.set(0, -0.16, 0.22);

      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.52, 8, 12), whaleMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.set(0, 0, -0.2);

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.22, -0.08, 0.06);
      const lw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), whaleMat);
      lw.scale.set(1.55, 0.22, 0.85);
      lw.position.set(-0.11, 0, -0.03);
      lwPivot.add(lw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.22, -0.08, 0.06);
      const rw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), whaleMat);
      rw.scale.set(1.55, 0.22, 0.85);
      rw.position.set(0.11, 0, -0.03);
      rwPivot.add(rw);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.54);
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.042, 0.2), whaleMat);
      fluke.position.z = -0.1;
      tailPivot.add(fluke);

      addCuteEyes(bodyGroup, 0.23, -0.02, 0.28, 0.03);
      bodyGroup.add(head, brow, jaw, torso, lwPivot, rwPivot, tailPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_blue_whale': {
      const blueMat = createToonMaterial('#2563EB');
      const skyBellyMat = createToonMaterial('#BFDBFE');
      const grooveMat = createToonMaterial('#93C5FD');

      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.86, 10, 16), blueMat);
      body.rotation.x = Math.PI / 2;
      body.scale.set(1.06, 1, 0.88);
      const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.78, 8, 12), skyBellyMat);
      belly.rotation.x = Math.PI / 2;
      belly.scale.set(0.96, 1, 0.48);
      belly.position.set(0, -0.12, 0.04);

      for (const gx of [-0.1, 0, 0.1]) {
        const pleat = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 0.52), grooveMat);
        pleat.position.set(gx, -0.21, 0.16);
        bodyGroup.add(pleat);
      }
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 6), blueMat);
      dorsal.scale.set(0.32, 1, 1.3);
      dorsal.rotation.x = -0.45;
      dorsal.position.set(0, 0.24, -0.24);

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.24, -0.08, 0.18);
      const lw = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), blueMat);
      lw.scale.set(2.05, 0.2, 0.78);
      lw.position.set(-0.16, 0, -0.06);
      lwPivot.add(lw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.24, -0.08, 0.18);
      const rw = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), blueMat);
      rw.scale.set(2.05, 0.2, 0.78);
      rw.position.set(0.16, 0, -0.06);
      rwPivot.add(rw);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.66);
      const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.044, 0.24), blueMat);
      fluke.position.z = -0.12;
      tailPivot.add(fluke);

      addCuteEyes(bodyGroup, 0.23, 0.02, 0.44, 0.032);
      bodyGroup.add(body, belly, dorsal, lwPivot, rwPivot, tailPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_sand_crab': {
      // Còng Biển Đỏ: agile coral-red shoreline crab with tall eye-stalks
      const shellMat = createToonMaterial('#F43F5E');
      const underMat = createToonMaterial('#FECDD3');
      const eyeStalkMat = createToonMaterial('#E11D48');

      const carapace = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.085, 0.19), shellMat);
      carapace.position.y = 0.06;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), shellMat);
      dome.scale.set(1.12, 0.45, 0.92);
      dome.position.y = 0.088;

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.14, 0.06, 0.1);
      const lClaw = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), underMat);
      lClaw.scale.set(0.85, 0.65, 1.35);
      lClaw.position.set(-0.04, 0.01, 0.07);
      lwPivot.add(lClaw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.14, 0.06, 0.1);
      const rClaw = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), underMat);
      rClaw.scale.set(0.85, 0.65, 1.35);
      rClaw.position.set(0.04, 0.01, 0.07);
      rwPivot.add(rClaw);

      for (const side of [-1, 1]) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.095, 6), eyeStalkMat);
        stalk.position.set(side * 0.055, 0.14, 0.085);
        bodyGroup.add(stalk);
        for (let l = 0; l < 3; l++) {
          const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.12, 4, 5), shellMat);
          leg.rotation.z = side * 0.95;
          leg.position.set(side * 0.16, 0.02, -0.055 + l * 0.055);
          bodyGroup.add(leg);
        }
      }
      addCuteEyes(bodyGroup, 0.055, 0.19, 0.09, 0.024);
      bodyGroup.add(carapace, dome, lwPivot, rwPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      break;
    }

    case 'sea_sand_bubbler': {
      // Dã Tràng Xe Cát: cute round golden sand-crab with rolled sand pellets beside claws
      const bodyMat = createToonMaterial('#F59E0B');
      const creamMat = createToonMaterial('#FEF3C7');
      const sandMat = createToonMaterial('#FDE68A');

      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), bodyMat);
      shell.scale.set(1.08, 0.72, 1.02);
      shell.position.y = 0.065;

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.12, 0.04, 0.09);
      const lClaw = new THREE.Mesh(new THREE.SphereGeometry(0.046, 7, 6), creamMat);
      lClaw.scale.set(0.85, 0.72, 1.25);
      lClaw.position.set(-0.02, 0, 0.055);
      lwPivot.add(lClaw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.12, 0.04, 0.09);
      const rClaw = new THREE.Mesh(new THREE.SphereGeometry(0.046, 7, 6), creamMat);
      rClaw.scale.set(0.85, 0.72, 1.25);
      rClaw.position.set(0.02, 0, 0.055);
      rwPivot.add(rClaw);

      // Cute signature sand ball next to dã tràng!
      const sandBall = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), sandMat);
      sandBall.position.set(0.05, 0.02, 0.175);

      for (const side of [-1, 1]) {
        for (let l = 0; l < 3; l++) {
          const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.085, 4, 5), bodyMat);
          leg.rotation.z = side * 1.1;
          leg.position.set(side * 0.14, 0.015, -0.05 + l * 0.05);
          bodyGroup.add(leg);
        }
      }
      addCuteEyes(bodyGroup, 0.048, 0.13, 0.09, 0.022);
      bodyGroup.add(shell, lwPivot, rwPivot, sandBall);
      leftWing = lwPivot;
      rightWing = rwPivot;
      break;
    }

    case 'sea_flower_crab': {
      // Ghẹ Xanh Hoa: patterned cyan-teal carapace with white spots & wide blue pincers
      const tealMat = createToonMaterial('#0284C7');
      const spotMat = createToonMaterial('#E0F2FE');
      const clawMat = createToonMaterial('#38BDF8');

      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), tealMat);
      shell.scale.set(1.42, 0.48, 0.94);
      shell.position.y = 0.055;

      for (const [sx, sz] of [
        [-0.08, 0.03],
        [0.08, 0.03],
        [0, -0.04],
        [-0.12, -0.04],
        [0.12, -0.04],
      ] as [number, number][]) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.025, 7, 5), spotMat);
        sp.scale.set(1.1, 0.45, 0.9);
        sp.position.set(sx, 0.115, sz);
        bodyGroup.add(sp);
      }

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.22, 0.05, 0.11);
      const lClaw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), clawMat);
      lClaw.scale.set(0.75, 0.58, 1.55);
      lClaw.position.set(-0.04, 0.01, 0.11);
      lwPivot.add(lClaw);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.22, 0.05, 0.11);
      const rClaw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), clawMat);
      rClaw.scale.set(0.75, 0.58, 1.55);
      rClaw.position.set(0.04, 0.01, 0.11);
      rwPivot.add(rClaw);

      for (const side of [-1, 1]) {
        for (let l = 0; l < 3; l++) {
          const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.12, 4, 5), clawMat);
          leg.rotation.z = side * 1.12;
          leg.position.set(side * 0.24, 0.01, -0.06 + l * 0.06);
          bodyGroup.add(leg);
        }
      }
      addCuteEyes(bodyGroup, 0.08, 0.11, 0.145, 0.024);
      bodyGroup.add(shell, lwPivot, rwPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      break;
    }

    case 'sea_mantis_shrimp': {
      // Tôm Tít Ngũ Sắc: emerald-magenta segmented armor + clubbed raptorial arms
      const emeraldMat = createToonMaterial('#10B981', {
        emissive: '#059669',
        emissiveIntensity: 0.25,
      });
      const magentaMat = createToonMaterial('#EC4899');
      const cyanMat = createToonMaterial('#22D3EE');

      const segColors = [emeraldMat, magentaMat, emeraldMat, cyanMat, emeraldMat];
      for (let i = 0; i < 5; i++) {
        const plate = new THREE.Mesh(
          new THREE.SphereGeometry(0.1 - i * 0.008, 10, 8),
          segColors[i],
        );
        plate.scale.set(1.12, 0.56, 0.92);
        plate.position.set(0, 0.045, 0.13 - i * 0.082);
        bodyGroup.add(plate);
      }

      const lwPivot = new THREE.Group();
      lwPivot.position.set(-0.08, 0.03, 0.18);
      const lClub = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), magentaMat);
      lClub.scale.set(0.75, 0.72, 1.35);
      lClub.position.set(-0.02, 0, 0.075);
      lwPivot.add(lClub);

      const rwPivot = new THREE.Group();
      rwPivot.position.set(0.08, 0.03, 0.18);
      const rClub = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), magentaMat);
      rClub.scale.set(0.75, 0.72, 1.35);
      rClub.position.set(0.02, 0, 0.075);
      rwPivot.add(rClub);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.025, -0.22);
      const fan = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.026, 0.11), cyanMat);
      fan.position.z = -0.055;
      tailPivot.add(fan);

      addCuteEyes(bodyGroup, 0.048, 0.095, 0.18, 0.024);
      bodyGroup.add(lwPivot, rwPivot, tailPivot);
      leftWing = lwPivot;
      rightWing = rwPivot;
      tail = tailPivot;
      break;
    }

    case 'sea_clam_yellow': {
      // Nghêu Vàng Ngọc: smooth golden-cream ribbed bivalve slightly parted
      const shellMat = createToonMaterial('#FDE047');
      const rimMat = createToonMaterial('#FFFBEB');
      const mantleMat = createToonMaterial('#FB923C');

      const bot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), shellMat);
      bot.scale.set(1.18, 0.42, 0.94);
      bot.position.y = -0.02;

      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 6, 16), mantleMat);
      inner.rotation.x = Math.PI / 2;
      inner.scale.set(1.12, 0.9, 1);
      inner.position.y = 0.015;

      const topHinge = new THREE.Group();
      topHinge.position.set(0, 0.015, -0.14);
      const upper = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), shellMat);
      upper.scale.set(1.18, 0.4, 0.94);
      upper.position.set(0, 0.035, 0.14);
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 5, 16), rimMat);
      stripe.rotation.x = Math.PI / 2;
      stripe.position.set(0, 0.07, 0.14);
      topHinge.add(upper, stripe);
      topHinge.rotation.x = -0.35;

      bodyGroup.add(bot, inner, topHinge);
      topShell = topHinge;
      break;
    }

    case 'sea_live_coral_fan': {
      // San Hô Quạt Sống: vibrant branching pink coral fan on reef stone
      const rockMat = createToonMaterial('#94A3B8');
      const fanMat = createToonMaterial('#F472B6', {
        emissive: '#EC4899',
        emissiveIntensity: 0.25,
      });
      const tipMat = createToonMaterial('#FDE047');

      const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), rockMat);
      base.scale.set(1.2, 0.55, 1.0);
      base.position.y = 0.01;
      bodyGroup.add(base);

      for (let i = -2; i <= 2; i++) {
        const ang = i * 0.28;
        const h = 0.28 - Math.abs(i) * 0.035;
        const branch = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.024, h, 5, 8),
          fanMat,
        );
        branch.position.set(Math.sin(ang) * 0.1, 0.05 + h * 0.48, 0);
        branch.rotation.z = -ang;
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), tipMat);
        tip.position.set(Math.sin(ang) * (0.1 + h * 0.45), 0.05 + Math.cos(ang) * h, 0);
        bodyGroup.add(branch, tip);
      }
      addCuteEyes(bodyGroup, 0.045, 0.06, 0.09, 0.018);
      break;
    }

    case 'sea_live_coral_brain': {
      // San Hô Não Ngọc: glowing purple dome brain coral with golden ridge veins
      const domeMat = createToonMaterial('#A855F7', {
        emissive: '#9333EA',
        emissiveIntensity: 0.35,
      });
      const ridgeMat = createToonMaterial('#E9D5FF', {
        emissive: '#D8B4FE',
        emissiveIntensity: 0.45,
      });
      const rockMat = createToonMaterial('#64748B');

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.07, 10), rockMat);
      base.position.y = 0.0;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        domeMat,
      );
      dome.scale.set(1.06, 0.88, 1.02);
      dome.position.y = 0.02;

      for (let r = 0; r < 5; r++) {
        const ridge = new THREE.Mesh(
          new THREE.TorusGeometry(0.145 - Math.abs(r - 2) * 0.02, 0.015, 6, 14, Math.PI * 0.9),
          ridgeMat,
        );
        ridge.position.set((r - 2) * 0.048, 0.065, 0);
        ridge.rotation.y = Math.PI / 2;
        bodyGroup.add(ridge);
      }
      addCuteEyes(bodyGroup, 0.058, 0.085, 0.165, 0.02);
      bodyGroup.add(base, dome);
      break;
    }

    case 'sea_octopus':
    default: {
      const bodyMat = createToonMaterial('#FBBF24');
      const ringMat = createToonMaterial('#0284C7', {
        emissive: '#38BDF8',
        emissiveIntensity: 0.72,
      });

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bodyMat);
      head.scale.set(0.98, 1.12, 1.02);
      head.position.y = 0.11;
      addCuteEyes(head, 0.075, 0.01, 0.13, 0.024);

      for (const [rx, ry, rz] of [
        [-0.1, 0.16, 0.08],
        [0.11, 0.15, 0.05],
        [0, 0.2, -0.11],
      ] as [number, number, number][]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.011, 5, 10), ringMat);
        ring.position.set(rx, ry, rz);
        ring.lookAt(rx * 2, ry * 2, rz * 2);
        bodyGroup.add(ring);
      }

      const tList: THREE.Object3D[] = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const tp = new THREE.Group();
        tp.position.set(Math.cos(ang) * 0.1, 0.01, Math.sin(ang) * 0.1);
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.15, 4, 6), bodyMat);
        arm.rotation.z = -Math.PI / 2 + 0.35;
        arm.rotation.y = -ang;
        arm.position.set(Math.cos(ang) * 0.09, -0.02, Math.sin(ang) * 0.09);
        tp.add(arm);
        bodyGroup.add(tp);
        tList.push(tp);
      }

      bodyGroup.add(head);
      tentacles = tList;
      break;
    }
  }

  return {
    root,
    bodyGroup,
    leftWing,
    rightWing,
    tail,
    tentacles,
    topShell,
    bell,
  };
}

export function buildSeaStaticMesh(seaId: string): THREE.Group {
  const handle = buildSea3DMesh(seaId);
  return handle.root;
}
