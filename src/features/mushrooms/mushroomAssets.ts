import * as THREE from 'three';
import { createToonMaterial } from '../../engine/materials';
import { getMushroomDef } from './mushroomCatalog';
import { getMushroomSoupDef } from './mushroomSoupCatalog';

export function buildMushroomSoup3DMesh(soupId: string): THREE.Group {
  const def = getMushroomSoupDef(soupId);
  const g = new THREE.Group();

  const bowlMat = createToonMaterial(def?.bowlColor ?? '#B46E3C');
  const bowlInnerMat = createToonMaterial('#FFF7EA');
  const brothMat = createToonMaterial(def?.brothColor ?? '#F59E0B', {
    emissive: def?.brothColor ?? '#F59E0B',
    emissiveIntensity: 0.22,
  });
  const garnishMat = createToonMaterial(def?.garnishColor ?? '#E5483F');
  const herbMat = createToonMaterial('#58B458');
  const spoonMat = createToonMaterial('#D99B58');

  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.09, 0),
    new THREE.Vector2(0.11, 0.025),
    new THREE.Vector2(0.165, 0.08),
    new THREE.Vector2(0.185, 0.145),
    new THREE.Vector2(0.172, 0.155),
    new THREE.Vector2(0.15, 0.105),
    new THREE.Vector2(0.001, 0.095),
  ];
  const bowlGeo = new THREE.LatheGeometry(pts, 18);
  bowlGeo.computeVertexNormals();
  const bowl = new THREE.Mesh(bowlGeo, bowlMat);
  g.add(bowl);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.178, 0.014, 8, 20),
    bowlInnerMat,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.148;
  g.add(rim);

  const broth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.162, 0.152, 0.022, 18),
    brothMat,
  );
  broth.position.y = 0.125;
  g.add(broth);

  // Floating mushroom slices & herb bits
  const slices: [number, number, number, number][] = [
    [-0.045, 0.139, 0.035, 0.028],
    [0.052, 0.14, -0.022, 0.024],
    [-0.015, 0.138, -0.055, 0.022],
  ];
  for (const [sx, sy, sz, sr] of slices) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(sr, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56),
      garnishMat,
    );
    cap.scale.set(1.15, 0.72, 1.0);
    cap.position.set(sx, sy, sz);
    g.add(cap);
  }
  for (const [hx, hz] of [
    [0.012, 0.048],
    [-0.062, -0.028],
    [0.058, 0.042],
  ]) {
    const herb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 7, 6), herbMat);
    herb.scale.set(1.3, 0.5, 0.8);
    herb.position.set(hx, 0.14, hz);
    g.add(herb);
  }

  // Cute wooden spoon resting on bowl rim
  const spoonGroup = new THREE.Group();
  spoonGroup.position.set(0.085, 0.155, -0.045);
  spoonGroup.rotation.set(0.22, 0.35, -0.45);
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.013, 0.17, 8),
    spoonMat,
  );
  handle.position.y = 0.07;
  const scoop = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 10, 8),
    spoonMat,
  );
  scoop.scale.set(1.0, 0.42, 1.25);
  scoop.position.y = -0.02;
  spoonGroup.add(handle, scoop);
  g.add(spoonGroup);

  return g;
}

/**
 * Builds distinct, smooth, cute 3D mushroom silhouettes (no sharp cones or boxy edges):
 * - `mushroom_common`: plump spotted dome duo with creamy skirt collar
 * - `mushroom_glow_lantern`: graceful S-curved stem with smooth rounded bell-lantern cap & glowing pearl
 * - `mushroom_coral_shelf`: curved stalk with layered smooth rounded petal shelves
 * - `mushroom_golden_trumpet`: smooth sculpted chanterelle goblet with rounded wavy lip
 * - `mushroom_amethyst_cluster`: trio of smooth rounded amethyst cushion caps on curved stems
 * - `mushroom_cave_jelly`: cave bioluminescent aqua jelly dome trio with soft spots & mossy mound
 * - `mushroom_cave_moonbell`: rare cave moonlit jellyfish-cap mushroom with pearl droplets
 */
export function buildMushroom3DMesh(
  mushroomId: string,
  mapCapOverride?: string,
): THREE.Group {
  const def = getMushroomDef(mushroomId);
  const g = new THREE.Group();

  const stemMat = createToonMaterial(def.stemColor);
  const accentMat = createToonMaterial(def.accentColor);
  const capColor =
    def.id === 'mushroom_common' && mapCapOverride
      ? mapCapOverride
      : def.capColor;
  const capMat = createToonMaterial(capColor, {
    ...(def.glowColor
      ? { emissive: def.glowColor, emissiveIntensity: 0.34 }
      : {}),
  });

  if (def.id === 'mushroom_glow_lantern') {
    // Graceful S-curved stem + smooth rounded bell cap (no sharp cone caps!)
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.02, 0.12, 0),
      new THREE.Vector3(0.025, 0.24, 0.015),
      new THREE.Vector3(0.08, 0.21, 0.03),
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 12, 0.021, 8, false),
      stemMat,
    );
    g.add(stem);

    // Dainty curved baby sprout with rounded dome cap
    const sideCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.01, 0, 0.005),
      new THREE.Vector3(-0.052, 0.058, 0.015),
      new THREE.Vector3(-0.07, 0.11, 0.022),
    ]);
    g.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(sideCurve, 8, 0.013, 7, false),
        stemMat,
      ),
    );
    const miniDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.58),
      capMat,
    );
    miniDome.scale.set(1.0, 0.88, 1.0);
    miniDome.position.set(-0.072, 0.105, 0.022);
    miniDome.rotation.z = 0.28;
    g.add(miniDome);

    // Smooth curved bell-dome cap
    const bellPts = [
      new THREE.Vector2(0.001, 0.105),
      new THREE.Vector2(0.038, 0.1),
      new THREE.Vector2(0.068, 0.076),
      new THREE.Vector2(0.088, 0.036),
      new THREE.Vector2(0.098, 0.008),
      new THREE.Vector2(0.086, 0.0),
      new THREE.Vector2(0.001, 0.018),
    ];
    const bellGeo = new THREE.LatheGeometry(bellPts, 16);
    bellGeo.computeVertexNormals();
    const bellCap = new THREE.Mesh(bellGeo, capMat);
    bellCap.position.set(0.084, 0.118, 0.032);
    bellCap.rotation.z = -0.18;
    g.add(bellCap);

    // Soft glowing pearl bead tucked gently beneath the bell rim
    const sporeCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 10, 8),
      createToonMaterial(def.accentColor, {
        emissive: def.capColor,
        emissiveIntensity: 0.48,
      }),
    );
    sporeCore.position.set(0.084, 0.114, 0.032);
    g.add(sporeCore);

    return g;
  }

  if (def.id === 'mushroom_coral_shelf') {
    // Graceful curved trunk + soft rounded overlapping scallop fans (no sharp edge cuts)
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.012, 0.1, 0),
      new THREE.Vector3(-0.008, 0.21, 0.008),
    ]);
    g.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(trunkCurve, 10, 0.034, 8, false),
        stemMat,
      ),
    );

    const shelfSpecs: [number, number, number, number, number][] = [
      [-0.038, 0.085, 0.022, 0.095, -0.35],
      [0.044, 0.13, -0.014, 0.11, 0.45],
      [-0.028, 0.172, 0.018, 0.1, -0.82],
      [0.018, 0.212, 0, 0.082, 0.18],
    ];
    for (let i = 0; i < shelfSpecs.length; i++) {
      const [sx, sy, sz, rad, rotY] = shelfSpecs[i];
      const fanGroup = new THREE.Group();
      fanGroup.position.set(sx, sy, sz);
      fanGroup.rotation.set(0.12, rotY, (i % 2 === 0 ? 1 : -1) * 0.07);

      const fanPetal = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 12, 8),
        i % 2 === 0 ? capMat : accentMat,
      );
      fanPetal.scale.set(1.12, 0.22, 0.85);
      fanPetal.position.set(rad * 0.34, 0, 0);
      fanGroup.add(fanPetal);

      const rimBead = new THREE.Mesh(
        new THREE.SphereGeometry(rad * 0.88, 10, 6),
        i % 2 === 0 ? accentMat : capMat,
      );
      rimBead.scale.set(1.06, 0.16, 0.78);
      rimBead.position.set(rad * 0.34, -0.006, 0);
      fanGroup.add(rimBead);

      g.add(fanGroup);
    }

    return g;
  }

  if (def.id === 'mushroom_golden_trumpet') {
    // Smooth sculpted chanterelle goblets with soft rolled rims (no rectangular box ribs)
    const buildTrumpet = (
      px: number,
      pz: number,
      sc: number,
      tiltX: number,
      tiltZ: number,
    ) => {
      const pts = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.024, 0),
        new THREE.Vector2(0.021, 0.07),
        new THREE.Vector2(0.036, 0.13),
        new THREE.Vector2(0.074, 0.185),
        new THREE.Vector2(0.104, 0.22),
        new THREE.Vector2(0.098, 0.232),
        new THREE.Vector2(0.072, 0.22),
        new THREE.Vector2(0.026, 0.175),
        new THREE.Vector2(0.001, 0.165),
      ];
      const trGeo = new THREE.LatheGeometry(pts, 16);
      trGeo.computeVertexNormals();
      const mesh = new THREE.Mesh(trGeo, capMat);
      mesh.scale.setScalar(sc);
      mesh.position.set(px, 0, pz);
      mesh.rotation.set(tiltX, 0, tiltZ);
      g.add(mesh);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.095 * sc, 0.011 * sc, 7, 16),
        accentMat,
      );
      rim.rotation.x = Math.PI * 0.5 + tiltX;
      rim.rotation.y = tiltZ;
      rim.position.set(
        px - Math.sin(tiltZ) * 0.222 * sc,
        0.222 * sc,
        pz + Math.sin(tiltX) * 0.222 * sc,
      );
      g.add(rim);
    };
    buildTrumpet(0.012, 0, 1.02, 0.04, -0.06);
    buildTrumpet(-0.072, 0.032, 0.7, 0.12, 0.24);
    return g;
  }

  if (def.id === 'mushroom_amethyst_cluster') {
    // Trio of smooth rounded amethyst cushion caps on curved stems (no sharp cones!)
    const specs: [number, number, number, number, number, number][] = [
      [0, 0, 0.165, 0.088, 0, 0],
      [-0.072, 0.036, 0.115, 0.06, 0.12, 0.22],
      [0.076, -0.028, 0.098, 0.054, -0.1, -0.2],
    ];
    for (const [px, pz, h, rad, tiltX, tiltZ] of specs) {
      const sg = new THREE.Group();
      sg.position.set(px, 0, pz);
      sg.rotation.set(tiltX, 0, tiltZ);

      const stalk = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 0.34, rad * 0.46, h, 10),
        stemMat,
      );
      stalk.position.y = h * 0.5;
      sg.add(stalk);

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(rad * 0.46, rad * 0.12, 7, 12),
        accentMat,
      );
      collar.rotation.x = Math.PI * 0.5;
      collar.position.y = h * 0.78;
      sg.add(collar);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        capMat,
      );
      cap.scale.set(1.04, 0.92, 1.04);
      cap.position.y = h * 0.92;
      sg.add(cap);

      const gill = new THREE.Mesh(
        new THREE.CircleGeometry(rad * 0.98, 14),
        accentMat,
      );
      gill.rotation.x = Math.PI * 0.5;
      gill.position.y = h * 0.91;
      sg.add(gill);

      g.add(sg);
    }
    return g;
  }

  if (def.id === 'mushroom_cave_jelly') {
    // Smooth, cute glowing cave aqua dome cluster with rounded glowing dots & curved stems
    const domeSpecs: [number, number, number, number, number, number][] = [
      [0.01, 0, 0.175, 0.096, 0.04, -0.06],
      [-0.076, 0.036, 0.118, 0.064, 0.14, 0.24],
      [0.078, -0.03, 0.095, 0.052, -0.1, -0.22],
    ];
    for (let idx = 0; idx < domeSpecs.length; idx++) {
      const [px, pz, h, rad, tiltX, tiltZ] = domeSpecs[idx];
      const sg = new THREE.Group();
      sg.position.set(px, 0, pz);
      sg.rotation.set(tiltX, 0, tiltZ);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 0.3, rad * 0.44, h, 10),
        stemMat,
      );
      stem.position.y = h * 0.5;
      sg.add(stem);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        capMat,
      );
      cap.scale.set(1.08, 0.86, 1.08);
      cap.position.y = h * 0.94;
      sg.add(cap);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(rad * 0.96, rad * 0.12, 7, 14),
        accentMat,
      );
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = h * 0.92;
      sg.add(rim);

      if (idx === 0) {
        const dots: [number, number, number, number][] = [
          [0, h * 0.94 + rad * 0.78, 0.008, 0.018],
          [0.048, h * 0.94 + rad * 0.52, 0.036, 0.014],
          [-0.046, h * 0.94 + rad * 0.5, -0.032, 0.013],
        ];
        for (const [dx, dy, dz, dr] of dots) {
          const dMesh = new THREE.Mesh(new THREE.SphereGeometry(dr, 8, 6), accentMat);
          dMesh.scale.set(1, 0.55, 1);
          dMesh.position.set(dx, dy, dz);
          sg.add(dMesh);
        }
      }
      g.add(sg);
    }
    return g;
  }

  if (def.id === 'mushroom_cave_moonbell') {
    // Delicate moonlit cave jellyfish-cap duo with soft tiered umbrella domes & pearl beads
    const moonSpecs: [number, number, number, number, number, number][] = [
      [0.008, 0, 0.19, 0.095, 0.03, -0.05],
      [-0.072, 0.032, 0.125, 0.062, 0.12, 0.2],
    ];
    for (let idx = 0; idx < moonSpecs.length; idx++) {
      const [px, pz, h, rad, tiltX, tiltZ] = moonSpecs[idx];
      const sg = new THREE.Group();
      sg.position.set(px, 0, pz);
      sg.rotation.set(tiltX, 0, tiltZ);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 0.25, rad * 0.4, h, 10),
        stemMat,
      );
      stem.position.y = h * 0.5;
      sg.add(stem);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
        capMat,
      );
      cap.scale.set(1.1, 0.94, 1.1);
      cap.position.y = h * 0.92;
      sg.add(cap);

      const innerCrown = new THREE.Mesh(
        new THREE.SphereGeometry(rad * 0.56, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        accentMat,
      );
      innerCrown.scale.set(1.05, 0.72, 1.05);
      innerCrown.position.y = h * 0.92 + rad * 0.54;
      sg.add(innerCrown);

      // Soft glowing under-rim pearls
      const pearlCount = idx === 0 ? 4 : 3;
      for (let p = 0; p < pearlCount; p++) {
        const pa = (p / pearlCount) * Math.PI * 2 + 0.4;
        const pearl = new THREE.Mesh(
          new THREE.SphereGeometry(rad * 0.15, 7, 6),
          accentMat,
        );
        pearl.position.set(
          Math.cos(pa) * rad * 0.62,
          h * 0.85,
          Math.sin(pa) * rad * 0.62,
        );
        sg.add(pearl);
      }

      g.add(sg);
    }
    return g;
  }

  // Default: cute smooth `mushroom_common` dome cap + tiny baby sprout!
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.046, 0.14, 10),
    stemMat,
  );
  stem.position.y = 0.07;
  g.add(stem);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.011, 7, 12),
    accentMat,
  );
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.112;
  g.add(ring);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capMat,
  );
  cap.scale.set(1.06, 0.84, 1.06);
  cap.position.y = 0.135;
  g.add(cap);

  const gill = new THREE.Mesh(
    new THREE.CircleGeometry(0.102, 14),
    accentMat,
  );
  gill.rotation.x = Math.PI * 0.5;
  gill.position.y = 0.134;
  g.add(gill);

  const spotOffsets: [number, number, number, number][] = [
    [0, 0.216, 0.01, 0.023],
    [0.06, 0.183, 0.04, 0.018],
    [-0.062, 0.181, 0.03, 0.017],
    [0.024, 0.177, -0.066, 0.017],
    [-0.046, 0.174, -0.05, 0.015],
  ];
  for (const [sx, sy, sz, sr] of spotOffsets) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(sr, 8, 6), accentMat);
    sp.scale.set(1, 0.52, 1);
    sp.position.set(sx, sy, sz);
    g.add(sp);
  }

  // Tiny cute baby sprout next to main mushroom
  const babyGroup = new THREE.Group();
  babyGroup.position.set(-0.078, 0, 0.042);
  babyGroup.rotation.z = 0.22;
  const babyStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.02, 0.068, 8),
    stemMat,
  );
  babyStem.position.y = 0.034;
  const babyCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capMat,
  );
  babyCap.scale.set(1.05, 0.84, 1.05);
  babyCap.position.y = 0.065;
  babyGroup.add(babyStem, babyCap);
  g.add(babyGroup);

  return g;
}

