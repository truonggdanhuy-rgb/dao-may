import * as THREE from 'three';
import { createToonMaterial } from '../../engine/materials';
import { getMushroomDef } from './mushroomCatalog';

/**
 * Builds distinct 3D low-poly mushroom silhouettes.
 * - `mushroom_common`: classic spotted dome cap (takes optional `mapCapOverride` so map clusters
 *   can show red/yellow/pink visually while inventory/encyclopedia icons strictly show red!)
 * - `mushroom_glow_lantern`: arched curved stem with hanging glowing bell-lantern cap
 * - `mushroom_coral_shelf`: stacked fan-like fluted shelf brackets
 * - `mushroom_golden_trumpet`: flared pleated trumpet/chanterelle goblet
 * - `mushroom_amethyst_cluster`: twin/triple faceted crystal-cap cluster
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
      ? { emissive: def.glowColor, emissiveIntensity: 0.48 }
      : {}),
  });

  if (def.id === 'mushroom_glow_lantern') {
    // Graceful arched stem holding a hanging glowing bell lantern
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.02, 0.14, 0),
      new THREE.Vector3(0.03, 0.25, 0.02),
      new THREE.Vector3(0.08, 0.22, 0.04),
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 10, 0.024, 7, false),
      stemMat,
    );
    g.add(stem);

    // Side mini sprout stem
    const sideStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.018, 0.11, 7),
      stemMat,
    );
    sideStem.position.set(-0.055, 0.055, 0.02);
    sideStem.rotation.z = 0.26;
    g.add(sideStem);

    const miniCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.075, 8),
      capMat,
    );
    miniCap.position.set(-0.068, 0.11, 0.02);
    miniCap.rotation.z = 0.26;
    g.add(miniCap);

    // Hanging glowing bell-lantern cap
    const bellPts = [
      new THREE.Vector2(0.001, 0.11),
      new THREE.Vector2(0.042, 0.095),
      new THREE.Vector2(0.078, 0.05),
      new THREE.Vector2(0.096, 0.008),
      new THREE.Vector2(0.082, 0.0),
      new THREE.Vector2(0.001, 0.02),
    ];
    const bellGeo = new THREE.LatheGeometry(bellPts, 14);
    bellGeo.computeVertexNormals();
    const bellCap = new THREE.Mesh(bellGeo, capMat);
    bellCap.position.set(0.085, 0.12, 0.04);
    bellCap.rotation.z = -0.18;
    g.add(bellCap);

    // Soft glowing spore core peeking beneath bell rim
    const sporeCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 6),
      createToonMaterial(def.accentColor, {
        emissive: def.capColor,
        emissiveIntensity: 0.72,
      }),
    );
    sporeCore.position.set(0.085, 0.118, 0.04);
    g.add(sporeCore);

    return g;
  }

  if (def.id === 'mushroom_coral_shelf') {
    // Sturdy base trunk + 4 tiered fan brackets overlapping neatly
    const baseStalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.052, 0.21, 8),
      stemMat,
    );
    baseStalk.position.y = 0.105;
    g.add(baseStalk);

    const shelfSpecs: [number, number, number, number, number][] = [
      [-0.03, 0.08, 0.02, 0.115, -0.35],
      [0.04, 0.125, -0.01, 0.135, 0.45],
      [-0.02, 0.17, 0.015, 0.12, -0.8],
      [0.015, 0.21, 0, 0.095, 0.15],
    ];
    for (let i = 0; i < shelfSpecs.length; i++) {
      const [sx, sy, sz, rad, rotY] = shelfSpecs[i];
      const fanGeo = new THREE.CylinderGeometry(
        rad,
        rad * 0.72,
        0.028,
        10,
        1,
        false,
        0,
        Math.PI * 1.25,
      );
      const fan = new THREE.Mesh(fanGeo, i % 2 === 0 ? capMat : accentMat);
      fan.position.set(sx, sy, sz);
      fan.rotation.set(0.14, rotY, (i % 2 === 0 ? 1 : -1) * 0.08);
      g.add(fan);

      const rimDot = new THREE.Mesh(
        new THREE.TorusGeometry(rad * 0.88, 0.008, 5, 10, Math.PI * 1.15),
        i % 2 === 0 ? accentMat : capMat,
      );
      rimDot.rotation.x = Math.PI * 0.5;
      rimDot.rotation.z = rotY - 0.1;
      rimDot.position.set(sx, sy + 0.012, sz);
      g.add(rimDot);
    }

    return g;
  }

  if (def.id === 'mushroom_golden_trumpet') {
    // Flared pleated chanterelle goblet (twinned)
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
        new THREE.Vector2(0.022, 0.09),
        new THREE.Vector2(0.048, 0.155),
        new THREE.Vector2(0.095, 0.215),
        new THREE.Vector2(0.112, 0.232),
        new THREE.Vector2(0.078, 0.215),
        new THREE.Vector2(0.001, 0.175),
      ];
      const trGeo = new THREE.LatheGeometry(pts, 12);
      trGeo.computeVertexNormals();
      const mesh = new THREE.Mesh(trGeo, capMat);
      mesh.scale.setScalar(sc);
      mesh.position.set(px, 0, pz);
      mesh.rotation.set(tiltX, 0, tiltZ);
      g.add(mesh);

      // Pleat ribs on outer funnel
      for (let r = 0; r < 6; r++) {
        const a = (r / 6) * Math.PI * 2;
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.008 * sc, 0.095 * sc, 0.01 * sc),
          accentMat,
        );
        rib.position.set(
          px + Math.cos(a) * 0.055 * sc,
          0.165 * sc,
          pz + Math.sin(a) * 0.055 * sc,
        );
        rib.rotation.y = -a;
        rib.rotation.z = 0.45;
        g.add(rib);
      }
    };
    buildTrumpet(0.01, 0, 1.05, 0.04, -0.06);
    buildTrumpet(-0.075, 0.035, 0.72, 0.14, 0.28);
    return g;
  }

  if (def.id === 'mushroom_amethyst_cluster') {
    // Faceted crystal-capped mushroom trio
    const buildCrystalShroom = (
      px: number,
      pz: number,
      h: number,
      rad: number,
      tiltX: number,
      tiltZ: number,
    ) => {
      const sg = new THREE.Group();
      sg.position.set(px, 0, pz);
      sg.rotation.set(tiltX, 0, tiltZ);

      const stalk = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 0.34, rad * 0.45, h, 6),
        stemMat,
      );
      stalk.position.y = h * 0.5;
      sg.add(stalk);

      // Sharp octahedral crystal prism cap
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(rad, h * 0.85, 6),
        capMat,
      );
      cap.position.y = h + h * 0.22;
      sg.add(cap);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 0.96, rad * 0.42, h * 0.18, 6),
        accentMat,
      );
      collar.position.y = h - h * 0.04;
      sg.add(collar);

      g.add(sg);
    };
    buildCrystalShroom(0, 0, 0.16, 0.095, 0, 0);
    buildCrystalShroom(-0.08, 0.04, 0.11, 0.065, 0.14, 0.24);
    buildCrystalShroom(0.085, -0.03, 0.095, 0.058, -0.1, -0.22);
    return g;
  }

  // Default: classic cute spotted `mushroom_common` dome cap!
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.048, 0.14, 8),
    stemMat,
  );
  stem.position.y = 0.07;
  g.add(stem);

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.054, 0.016, 8),
    accentMat,
  );
  ring.position.y = 0.112;
  g.add(ring);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.108, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capMat,
  );
  cap.scale.set(1.06, 0.84, 1.06);
  cap.position.y = 0.135;
  g.add(cap);

  // Under-cap gill disc
  const gill = new THREE.Mesh(
    new THREE.CircleGeometry(0.104, 12),
    accentMat,
  );
  gill.rotation.x = Math.PI * 0.5;
  gill.position.y = 0.134;
  g.add(gill);

  // Cute white spots on cap
  const spotOffsets: [number, number, number, number][] = [
    [0, 0.218, 0.01, 0.024],
    [0.062, 0.184, 0.042, 0.019],
    [-0.065, 0.182, 0.032, 0.018],
    [0.025, 0.178, -0.068, 0.018],
    [-0.048, 0.175, -0.052, 0.016],
  ];
  for (const [sx, sy, sz, sr] of spotOffsets) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(sr, 7, 5), accentMat);
    sp.scale.set(1, 0.52, 1);
    sp.position.set(sx, sy, sz);
    g.add(sp);
  }

  return g;
}
