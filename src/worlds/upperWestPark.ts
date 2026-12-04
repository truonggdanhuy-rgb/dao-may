import * as THREE from 'three';
import { createLambertMaterial, createToonMaterial } from '../engine/materials';
import type { CircleCollider } from './islandFloraProps';
import type { BoxCollider, PicnicSeatInfo } from './upperTownPlateau';

export const SPRING_HORSE_SEAT_IDS = [901, 902, 903] as const;
export const FERRIS_SEAT_ID = 905;

export const WEST_PARK_GOLDEN_TREES: readonly [number, number, number, number][] = [
  [-28.2, -29.2, 1.15, 0.85],
  [-27.8, -18.5, 1.08, 1.15],
  [-27.6, -38.0, 1.16, 0.55],
  [-16.2, -38.6, 1.12, 0.25],
  [-10.4, -34.2, 1.08, -0.9],
  [-7.6, -17.2, 1.04, -1.1],
  [-24.4, -27.8, 1.06, 0.4],
];

export const WEST_PARK_ROCK_SPOTS: readonly {
  x: number;
  z: number;
  scale: number;
  rotY: number;
  topOffset: number;
}[] = [
  { x: -26.8, z: -32.2, scale: 0.92, rotY: 0.6, topOffset: 0.72 },
  { x: -11.4, z: -25.2, scale: 0.86, rotY: 2.1, topOffset: 0.68 },
  { x: -26.5, z: -17.4, scale: 0.88, rotY: 1.4, topOffset: 0.7 },
  { x: -15.4, z: -36.2, scale: 0.82, rotY: -0.7, topOffset: 0.65 },
];

export const WEST_PARK_DAISY_BUSHES: readonly {
  x: number;
  z: number;
  scale: number;
  rotY: number;
}[] = [
  { x: -26.8, z: -26.8, scale: 1.08, rotY: 0.3 },
  { x: -25.4, z: -19.8, scale: 1.02, rotY: 1.4 },
  { x: -20.0, z: -27.2, scale: 0.98, rotY: 2.2 },
  { x: -16.8, z: -28.6, scale: 1.04, rotY: 0.9 },
  { x: -10.6, z: -29.2, scale: 1.0, rotY: 1.8 },
  { x: -11.0, z: -21.4, scale: 1.02, rotY: 2.7 },
  { x: -15.2, z: -19.6, scale: 0.98, rotY: 0.5 },
  { x: -20.2, z: -16.8, scale: 1.04, rotY: 1.2 },
  { x: -27.8, z: -34.2, scale: 1.06, rotY: 2.0 },
  { x: -16.8, z: -34.6, scale: 1.02, rotY: 0.8 },
  { x: -11.8, z: -33.2, scale: 0.98, rotY: 1.6 },
  { x: -24.8, z: -18.8, scale: 1.04, rotY: 2.5 },
];

export interface WestParkSpringHorseHandle extends PicnicSeatInfo {
  setOccupied: (occupied: boolean) => void;
  getWorldPose: (outPos: THREE.Vector3) => number;
}

export interface WestParkFerrisSeatHandle extends PicnicSeatInfo {
  setOccupied: (occupied: boolean) => void;
  getWorldPose: (outPos: THREE.Vector3) => number;
  getDismountPos: () => { x: number; y: number; z: number };
}

export interface WestParkLandmarkAnchor {
  id: 'fossil-center' | 'cloud-gallery' | 'ferris-wheel';
  title: string;
  x: number;
  y: number;
  z: number;
  groundX: number;
  groundZ: number;
}

export interface ObservatoryElevatorInfo {
  towerCenterX: number;
  towerCenterZ: number;
  deckY: number;
  baseY: number;
  cabinX: number;
  cabinZ: number;
  boardBottomX: number;
  boardBottomZ: number;
  boardTopX: number;
  boardTopZ: number;
  labelPosBottom: THREE.Vector3;
  labelPosTop: THREE.Vector3;
  rayTargets: THREE.Object3D[];
  setProgress: (t: number) => void;
  getCabinY: () => number;
  getGroundHeight: (x: number, z: number, currentY: number) => number | null;
  resolveSummitCollision: (
    x: number,
    z: number,
    actorRadius: number,
  ) => { x: number; z: number };
}

export interface UpperWestParkHandle {
  teaSeats: PicnicSeatInfo[];
  teaTable: { id: number; x: number; z: number; seatIds: number[] };
  springHorseSeats: WestParkSpringHorseHandle[];
  springHorsesCenter: { x: number; z: number };
  ferrisSeat: WestParkFerrisSeatHandle;
  fossilCenterAnchor: WestParkLandmarkAnchor;
  fossilCenterRayTargets: THREE.Object3D[];
  cloudGalleryAnchor: WestParkLandmarkAnchor;
  cloudGalleryRayTargets: THREE.Object3D[];
  ferrisWheelAnchor: WestParkLandmarkAnchor;
  ferrisWheelRayTargets: THREE.Object3D[];
  elevator: ObservatoryElevatorInfo;
  update: (elapsed: number, delta: number, activeNearPark: boolean) => void;
}

/**
 * Wide clear zone across the West Upper Plateau Park so random boulders/trees/bushes
 * never block promenades, lawns, or landmarks.
 */
export function isInsideWestParkClearZone(x: number, z: number): boolean {
  if (x >= -29.2 && x <= -9.8 && z >= -39.8 && z <= -11.8) {
    return true;
  }
  return false;
}

export function buildUpperWestPark(
  parentGroup: THREE.Group,
  plateauY: number,
  circleColliders: CircleCollider[],
  boxColliders: BoxCollider[],
): UpperWestParkHandle {
  const parkGroup = new THREE.Group();
  parentGroup.add(parkGroup);

  // Shared refined architectural materials
  const stonePathMat = createLambertMaterial('#EDE4D3');
  const stoneCurbMat = createLambertMaterial('#CBBFA9');
  const marbleLightMat = createToonMaterial('#FFF9F0');
  const creamWallMat = createToonMaterial('#FFF6E8');
  const warmSandstoneMat = createToonMaterial('#E4CFAF');
  const sandstoneTrimMat = createToonMaterial('#C5A97E');
  const woodDarkMat = createToonMaterial('#7C4E2C');
  const woodWarmMat = createToonMaterial('#B67B4A');
  const goldTrimMat = createToonMaterial('#F59E0B', {
    emissive: '#B45309',
    emissiveIntensity: 0.14,
  });
  const brassMat = createToonMaterial('#D97706', {
    emissive: '#92400E',
    emissiveIntensity: 0.16,
  });
  const slateRoofMat = createToonMaterial('#2F6475');
  const slateDarkMat = createToonMaterial('#234A57');
  const cobaltMat = createToonMaterial('#2563EB');
  const deepIndigoMat = createToonMaterial('#1E3A8A');
  const skyBlueMat = createToonMaterial('#38BDF8');
  const skySoftMat = createToonMaterial('#BAE6FD');
  const glassSkyMat = createToonMaterial('#BAE6FD', {
    emissive: '#7DD3FC',
    emissiveIntensity: 0.22,
  });
  const warmWindowGlowMat = createToonMaterial('#FEF3C7', {
    emissive: '#FBBF24',
    emissiveIntensity: 0.28,
  });
  const lanternGlowMat = createToonMaterial('#FEF08A', {
    emissive: '#FACC15',
    emissiveIntensity: 0.65,
  });
  const ironMat = createToonMaterial('#334155');
  const leafDarkMat = createToonMaterial('#3B8246');

  // ---------------------------------------------------------------------------
  // 1. NATURAL LARGE SPACED STEPPING STONES (Zero Overlap, Zero Z-Fighting!)
  // ---------------------------------------------------------------------------
  const steppingStoneMats = [
    createLambertMaterial('#DED5C3'),
    createLambertMaterial('#CFC4AF'),
    createLambertMaterial('#C4B9A5'),
  ];
  const steppingStoneGeo = new THREE.CylinderGeometry(0.64, 0.7, 0.085, 7);
  const placedStones: { x: number; z: number; r: number }[] = [];

  const addSteppingStone = (
    x: number,
    z: number,
    scaleX: number,
    scaleZ: number,
    rotY: number,
    toneIdx: number,
  ) => {
    const boundR = 0.7 * Math.max(scaleX, scaleZ);
    for (let i = 0; i < placedStones.length; i++) {
      const ps = placedStones[i];
      if (Math.hypot(x - ps.x, z - ps.z) < ps.r + boundR + 0.24) {
        return; // Guarantees clear grass gap between all stones (zero overlap / Z-fighting!)
      }
    }
    const idx = placedStones.length;
    placedStones.push({ x, z, r: boundR });
    const stone = new THREE.Mesh(
      steppingStoneGeo,
      steppingStoneMats[toneIdx % steppingStoneMats.length],
    );
    stone.position.set(x, plateauY - 0.012 + (idx % 7) * 0.0018, z);
    stone.scale.set(scaleX, 1, scaleZ);
    stone.rotation.y = rotY;
    parkGroup.add(stone);
  };

  const addSteppingStonePath = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    stepSpacing: number,
    seedOffset: number,
  ) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dz);
    const count = Math.max(2, Math.floor(dist / stepSpacing));
    const nx = -dz / (dist || 1);
    const nz = dx / (dist || 1);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const sideJitter = ((i + seedOffset) % 2 === 0 ? 1 : -1) * 0.14;
      const sx = x0 + dx * t + nx * sideJitter;
      const sz = z0 + dz * t + nz * sideJitter;
      const scX = 0.84 + (((i * 7 + seedOffset) % 4) * 0.05);
      const scZ = 0.72 + (((i * 3 + seedOffset) % 4) * 0.05);
      const rot = ((i * 1.17 + seedOffset * 0.7) % (Math.PI * 2));
      addSteppingStone(sx, sz, scX, scZ, rot, i + seedOffset);
    }
  };

  // West Bridge (-7.9, -23.0) -> Observatory Elevator (-19.8, -23.0)
  addSteppingStonePath(-7.9, -23.0, -19.8, -23.0, 1.48, 1);
  // Central North-South Promenade (-18.2, -18.2) -> (-18.2, -29.8)
  addSteppingStonePath(-18.2, -18.2, -18.2, -29.8, 1.48, 3);
  // North-West Spur to Cloud Gallery Forecourt (-19.5, -30.8) -> (-22.2, -31.7)
  addSteppingStonePath(-19.5, -30.8, -22.2, -31.7, 1.45, 5);
  // North-East Spur to Fossil Center Steps (-13.6, -24.5) -> (-13.6, -26.0)
  addSteppingStonePath(-13.6, -24.5, -13.6, -26.0, 1.4, 2);
  // South Spur to Cloud Ferris Wheel Deck (-17.2, -21.2) -> (-16.2, -17.4)
  addSteppingStonePath(-17.2, -21.2, -16.2, -17.4, 1.48, 4);
  // South-West Spur to Spring Horses (-19.7, -20.5) -> (-22.6, -18.5)
  addSteppingStonePath(-19.7, -20.5, -22.6, -18.5, 1.45, 6);
  // South-East Link to Garden Tea Patio (-15.8, -21.5) -> (-14.7, -20.2)
  addSteppingStonePath(-15.8, -21.5, -14.7, -20.2, 1.4, 7);

  // Only 3 well-spaced perimeter Park Lamp Posts (strictly outside walkways!)
  const lampPostSpecs: [number, number][] = [
    [-10.4, -20.8],
    [-20.3, -20.8],
    [-16.2, -29.2],
  ];
  const lampPoleGeo = new THREE.CylinderGeometry(0.055, 0.075, 2.15, 8);
  const lampBaseGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.22, 8);
  const lampHeadGeo = new THREE.SphereGeometry(0.16, 10, 8);
  const lampCapGeo = new THREE.ConeGeometry(0.22, 0.14, 8);
  for (const [lx, lz] of lampPostSpecs) {
    const lg = new THREE.Group();
    lg.position.set(lx, plateauY, lz);
    const base = new THREE.Mesh(lampBaseGeo, ironMat);
    base.position.y = 0.11;
    const pole = new THREE.Mesh(lampPoleGeo, ironMat);
    pole.position.y = 1.14;
    const head = new THREE.Mesh(lampHeadGeo, lanternGlowMat);
    head.position.y = 2.28;
    const cap = new THREE.Mesh(lampCapGeo, ironMat);
    cap.position.y = 2.44;
    lg.add(base, pole, head, cap);
    parkGroup.add(lg);
    circleColliders.push({ x: lx, z: lz, radius: 0.22 });
  }

  // ---------------------------------------------------------------------------
  // 2. GRAND VIỆN TRƯNG BÀY ĐẢO MÂY (Monumental Unobstructed Cloud Exhibition Hall)
  //    Centered at (-22.4, -36.2), rotY = 0 — huge 8.4m facade facing straight South
  //    across completely open central lawn so nothing ever blocks it!
  // ---------------------------------------------------------------------------
  const GALLERY_X = -22.4;
  const GALLERY_Z = -36.2;
  const galleryGroup = new THREE.Group();
  galleryGroup.position.set(GALLERY_X, plateauY, GALLERY_Z);
  parkGroup.add(galleryGroup);

  const cloudPearlMat = createToonMaterial('#FFFFFF', {
    emissive: '#E0F2FE',
    emissiveIntensity: 0.16,
  });
  const cloudSoftBlueMat = createToonMaterial('#DCEFFE', {
    emissive: '#BAE6FD',
    emissiveIntensity: 0.14,
  });
  const gallerySkyTrimMat = createToonMaterial('#0EA5E9');
  const galleryGoldMat = createToonMaterial('#FBBF24', {
    emissive: '#D97706',
    emissiveIntensity: 0.15,
  });

  // Wide marble forecourt apron & 2-step grand podium (8.8m x 5.6m), buried slightly below terrain to prevent Z-fighting
  const gForecourt = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.1, 2.4),
    stonePathMat,
  );
  gForecourt.position.set(0, 0.0, 3.6);
  const gStep1 = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.28, 5.2),
    stoneCurbMat,
  );
  gStep1.position.y = 0.08;
  const gStep2 = new THREE.Mesh(
    new THREE.BoxGeometry(8.3, 0.24, 4.7),
    marbleLightMat,
  );
  gStep2.position.y = 0.3;
  const gStairWide = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.18, 0.9),
    marbleLightMat,
  );
  gStairWide.position.set(0, 0.16, 2.75);
  const gStairLow = new THREE.Mesh(
    new THREE.BoxGeometry(3.7, 0.16, 1.25),
    stonePathMat,
  );
  gStairLow.position.set(0, 0.03, 3.05);
  galleryGroup.add(gForecourt, gStep1, gStep2, gStairWide, gStairLow);

  // Side stair cheek walls with golden finials
  for (const sx of [-1.85, 1.85]) {
    const cheek = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.44, 1.15),
      stoneCurbMat,
    );
    cheek.position.set(sx, 0.24, 2.8);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      galleryGoldMat,
    );
    orb.position.set(sx, 0.56, 3.22);
    galleryGroup.add(cheek, orb);
  }

  // Symmetrical Grand Museum Massing: Tall Central Atrium + Left/Right Glass Exhibition Wings (strictly non-coplanar!)
  const gCentralHall = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 4.18, 4.08),
    marbleLightMat,
  );
  gCentralHall.position.set(0, 2.46, 0);
  const gWingL = new THREE.Mesh(
    new THREE.BoxGeometry(2.38, 3.24, 3.55),
    creamWallMat,
  );
  gWingL.position.set(-2.96, 1.98, -0.1);
  const gWingR = gWingL.clone();
  gWingR.position.x = 2.96;
  galleryGroup.add(gCentralHall, gWingL, gWingR);

  // Crisp Sky-Blue & Gold Entablature Cornice Bands
  const gCenterBand = new THREE.Mesh(
    new THREE.BoxGeometry(4.15, 0.34, 4.32),
    gallerySkyTrimMat,
  );
  gCenterBand.position.set(0, 4.58, 0);
  const gCenterGoldRim = new THREE.Mesh(
    new THREE.BoxGeometry(4.28, 0.14, 4.44),
    galleryGoldMat,
  );
  gCenterGoldRim.position.set(0, 4.37, 0);
  // Left & Right Wing Sky-Blue Cornices (kept inside Central Hall z=[-2.04, 2.04] so rear wall has zero Z-fighting)
  const gWingBandL = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.28, 3.78),
    gallerySkyTrimMat,
  );
  gWingBandL.position.set(-2.96, 3.66, -0.1);
  const gWingBandR = gWingBandL.clone();
  gWingBandR.position.x = 2.96;
  galleryGroup.add(gCenterBand, gCenterGoldRim, gWingBandL, gWingBandR);

  // 6 Fluted Sky-Marble Columns with Golden Capitals cleanly proud of walls
  for (const cx of [-3.9, -1.75, -1.05, 1.05, 1.75, 3.9]) {
    const isCenter = Math.abs(cx) < 2.0;
    const h = isCenter ? 3.85 : 3.05;
    const cz = isCenter ? 2.24 : 1.88;
    const colBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.24, 12),
      galleryGoldMat,
    );
    colBase.position.set(cx, 0.51, cz);
    const colShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.155, h, 12),
      cloudSoftBlueMat,
    );
    colShaft.position.set(cx, 0.62 + h * 0.5, cz);
    const colCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.2, 0.38),
      galleryGoldMat,
    );
    colCap.position.set(cx, 0.66 + h, cz);
    galleryGroup.add(colBase, colShaft, colCap);
  }

  // Grand Arched Glass Atrium Entrance + Golden Winged Cloud Medallion above Door
  const gDoorArch = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 0.3, 20, 1, false, 0, Math.PI),
    galleryGoldMat,
  );
  gDoorArch.rotation.z = Math.PI / 2;
  gDoorArch.rotation.y = Math.PI / 2;
  gDoorArch.position.set(0, 2.55, 2.06);
  const gDoorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 2.2, 0.22),
    gallerySkyTrimMat,
  );
  gDoorFrame.position.set(0, 1.5, 2.06);
  const gDoorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 1.98, 0.26),
    glassSkyMat,
  );
  gDoorGlass.position.set(0, 1.48, 2.07);
  const gDoorMullion = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.0, 0.3),
    galleryGoldMat,
  );
  gDoorMullion.position.set(0, 1.48, 2.08);
  galleryGroup.add(gDoorArch, gDoorFrame, gDoorGlass, gDoorMullion);

  // Carved Cloud Relief Plaque centered above the archway
  const plaqueFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.52, 0.16),
    deepIndigoMat,
  );
  plaqueFrame.position.set(0, 3.92, 2.05);
  for (const [px, py, r] of [
    [0, 3.94, 0.16],
    [-0.2, 3.88, 0.12],
    [0.2, 3.88, 0.12],
  ] as [number, number, number][]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudPearlMat);
    p.position.set(px, py, 2.13);
    galleryGroup.add(p);
  }
  galleryGroup.add(plaqueFrame);

  // Wing Exhibition Showcase Windows with Visible Illuminated Display Pedestals Inside!
  for (const side of [-1, 1]) {
    const wx = side * 2.95;
    const winFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 2.08, 0.14),
      galleryGoldMat,
    );
    winFrame.position.set(wx, 1.92, 1.69);
    const winAlcove = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 1.88, 0.18),
      deepIndigoMat,
    );
    winAlcove.position.set(wx, 1.92, 1.7);
    const showcasePed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.65, 10),
      marbleLightMat,
    );
    showcasePed.position.set(wx, 1.32, 1.74);
    const exhibitArt =
      side < 0
        ? new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glassSkyMat)
        : new THREE.Mesh(new THREE.TorusKnotGeometry(0.18, 0.055, 28, 6), galleryGoldMat);
    exhibitArt.position.set(wx, 1.95, 1.76);
    const glassPane = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 1.9, 0.05),
      new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.34,
      }),
    );
    glassPane.position.set(wx, 1.92, 1.82);
    galleryGroup.add(winFrame, winAlcove, showcasePed, exhibitArt, glassPane);
  }

  // MONUMENTAL SCULPTED LAYERED CLOUD CANOPY ROOF ("hình mái là đám mây" — grand & clean!)
  const cloudRoofGroup = new THREE.Group();
  cloudRoofGroup.position.set(0, 4.72, -0.05);
  galleryGroup.add(cloudRoofGroup);

  const galleryCloudBillows: [number, number, number, number, number, number, boolean][] = [
    // Lower wide terrace cloud rim spanning across both wings (9.2m total span!)
    [0, 0.2, 0, 2.4, 0.95, 2.05, false],
    [-2.1, 0.05, 0.05, 1.85, 0.85, 1.8, false],
    [2.1, 0.05, 0.05, 1.85, 0.85, 1.8, false],
    [-3.75, -0.15, 0.05, 1.32, 0.72, 1.5, false],
    [3.75, -0.15, 0.05, 1.32, 0.72, 1.5, false],
    // Upper luminous pearly cumulus crown
    [-1.45, 0.88, 0.0, 1.55, 1.02, 1.45, true],
    [1.45, 0.88, 0.0, 1.55, 1.02, 1.45, true],
    [0, 1.25, 0.0, 1.92, 1.22, 1.62, true],
    [-0.75, 1.62, -0.05, 1.18, 0.95, 1.18, true],
    [0.75, 1.62, -0.05, 1.18, 0.95, 1.18, true],
    [0, 2.05, 0.0, 1.15, 0.92, 1.12, true],
  ];
  for (const [cx, cy, cz, rx, ry, rz, bright] of galleryCloudBillows) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(1, 18, 12),
      bright ? cloudPearlMat : cloudSoftBlueMat,
    );
    puff.position.set(cx, cy, cz);
    puff.scale.set(rx, ry, rz);
    cloudRoofGroup.add(puff);
  }

  // Golden Sky-Halo Spire crowning the Cloud Roof + drifting satellite cloudlets
  const sunRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.07, 10, 24),
    galleryGoldMat,
  );
  sunRing.position.set(0, 3.15, 0);
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 12, 10),
    lanternGlowMat,
  );
  sunCore.position.set(0, 3.15, 0);
  cloudRoofGroup.add(sunRing, sunCore);

  const cloudletL = new THREE.Group();
  cloudletL.position.set(-4.85, 1.05, 0.8);
  const clA = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), cloudPearlMat);
  const clB = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), cloudSoftBlueMat);
  clB.position.set(0.32, -0.06, 0);
  cloudletL.add(clA, clB);
  const cloudletR = cloudletL.clone();
  cloudletR.position.set(4.85, 1.15, 0.8);
  cloudletR.rotation.y = Math.PI;
  cloudRoofGroup.add(cloudletL, cloudletR);

  // Coming Soon Velvet Barrier Posts neatly in front of central stair bottom
  const velvetMat = createToonMaterial('#E11D48');
  for (const sx of [-1.45, 1.45]) {
    const stanchion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.06, 0.72, 8),
      galleryGoldMat,
    );
    stanchion.position.set(sx, 0.36, 3.55);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), galleryGoldMat);
    orb.position.set(sx, 0.75, 3.55);
    galleryGroup.add(stanchion, orb);
  }
  const ropeSpan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 2.86, 8),
    velvetMat,
  );
  ropeSpan.rotation.z = Math.PI / 2;
  ropeSpan.position.set(0, 0.58, 3.55);
  galleryGroup.add(ropeSpan);

  const galleryHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 7.2, 5.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  galleryHitBox.position.y = 3.6;
  galleryGroup.add(galleryHitBox);

  boxColliders.push({
    minX: GALLERY_X - 4.45,
    maxX: GALLERY_X + 4.45,
    minZ: GALLERY_Z - 2.65,
    maxZ: GALLERY_Z + 3.2,
  });

  const cloudGalleryAnchor: WestParkLandmarkAnchor = {
    id: 'cloud-gallery',
    title: 'Viện Trưng Bày Đảo Mây',
    x: GALLERY_X,
    y: plateauY + 7.9,
    z: GALLERY_Z + 1.2,
    groundX: GALLERY_X,
    groundZ: GALLERY_Z + 4.15,
  };
  const cloudGalleryRayTargets: THREE.Object3D[] = [
    gCentralHall,
    gWingL,
    gWingR,
    galleryHitBox,
    gDoorGlass,
  ];

  // ---------------------------------------------------------------------------
  // 3. TRUNG TÂM GIÁM ĐỊNH HÓA THẠCH (Detailed Non-Overlapping Paleontology Hall)
  //    Center (-13.6, -29.6), rotY = 0 (faces South +Z cleanly onto open promenade)
  // ---------------------------------------------------------------------------
  const FOSSIL_X = -13.6;
  const FOSSIL_Z = -29.6;
  const fossilCenterGroup = new THREE.Group();
  fossilCenterGroup.position.set(FOSSIL_X, plateauY, FOSSIL_Z);
  parkGroup.add(fossilCenterGroup);

  const terracottaMat = createToonMaterial('#C26D4A');
  const soilMat = createToonMaterial('#5C4033');

  // Grounded sandstone plinth & strictly non-coplanar front steps (zero Z-fighting!)
  const fossilPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(5.56, 0.32, 4.0),
    sandstoneTrimMat,
  );
  fossilPlinth.position.y = 0.08; // spans [-0.08, +0.24]
  const fossilStep2 = new THREE.Mesh(
    new THREE.BoxGeometry(2.76, 0.24, 0.68),
    stonePathMat,
  );
  fossilStep2.position.set(0, 0.06, 2.3); // overlaps plinth cleanly by 4cm, top +0.18
  const fossilStep1 = new THREE.Mesh(
    new THREE.BoxGeometry(3.16, 0.16, 0.68),
    stoneCurbMat,
  );
  fossilStep1.position.set(0, 0.01, 2.94); // overlaps step2 cleanly by 4cm, top +0.09
  fossilCenterGroup.add(fossilPlinth, fossilStep2, fossilStep1);

  // Main Sandstone & Cream-Limestone Museum Hall (strictly non-coplanar corners, trims, and roof layers!)
  const fossilBody = new THREE.Mesh(
    new THREE.BoxGeometry(4.76, 2.58, 3.06),
    creamWallMat,
  );
  fossilBody.position.y = 1.5; // [0.21, 2.79]
  const fossilWaistTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.92, 0.18, 3.22),
    sandstoneTrimMat,
  );
  fossilWaistTrim.position.y = 0.31; // [0.22, 0.40], x=+-2.46, z=+-1.61
  const fossilCornice = new THREE.Mesh(
    new THREE.BoxGeometry(5.16, 0.22, 3.46),
    warmSandstoneMat,
  );
  fossilCornice.position.y = 2.83; // [2.72, 2.94], x=+-2.58, z=+-1.73
  fossilCenterGroup.add(fossilBody, fossilWaistTrim, fossilCornice);

  // Corner sandstone pillars strictly proud of walls & waist trim and shy of cornice (zero coplanar faces!)
  for (const sx of [-2.36, 2.36]) {
    for (const sz of [-1.51, 1.51]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 2.4, 0.36),
        warmSandstoneMat,
      );
      pilaster.position.set(sx, 1.57, sz); // x spans [2.18, 2.54], z spans [1.33, 1.69], y spans [0.37, 2.77]
      fossilCenterGroup.add(pilaster);
    }
  }

  // Crisp Extruded Symmetrical Pitched Gable Roof (3cm vertical overlap between layers = zero Z-fighting!)
  const fossilEavesSlab = new THREE.Mesh(
    new THREE.BoxGeometry(5.44, 0.16, 3.74),
    slateDarkMat,
  );
  fossilEavesSlab.position.y = 2.99; // [2.91, 3.07]
  fossilCenterGroup.add(fossilEavesSlab);

  const buildGablePrism = (spanW: number, peakH: number, depthD: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(-spanW * 0.5, 0);
    sh.lineTo(spanW * 0.5, 0);
    sh.lineTo(0, peakH);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: depthD, bevelEnabled: false });
    geo.translate(0, 0, -depthD * 0.5);
    return geo;
  };

  const mainRoofMesh = new THREE.Mesh(
    buildGablePrism(5.2, 1.24, 3.48),
    slateRoofMat,
  );
  mainRoofMesh.position.set(0, 3.04, 0);
  const mainRidgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.18, 3.58),
    goldTrimMat,
  );
  mainRidgeBeam.position.set(0, 4.29, 0);
  fossilCenterGroup.add(mainRoofMesh, mainRidgeBeam);

  // Raised Rooftop Skylight Lantern cleanly perched ABOVE the roof ridge (zero overlap!)
  const lanternBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.36, 1.42),
    warmSandstoneMat,
  );
  lanternBase.position.y = 4.18;
  const lanternGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.44, 1.2),
    glassSkyMat,
  );
  lanternGlass.position.y = 4.54;
  const lanternRoof = new THREE.Mesh(
    buildGablePrism(1.88, 0.48, 1.48),
    slateDarkMat,
  );
  lanternRoof.position.y = 4.72;
  const lanternFinial = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    goldTrimMat,
  );
  lanternFinial.position.y = 5.24;
  fossilCenterGroup.add(lanternBase, lanternGlass, lanternRoof, lanternFinial);

  // Dedicated Projecting Front Portico & Strictly Front-Mounted Ammonite Logo Medallion
  const PORTICO_Z = 1.98;
  for (const px of [-0.98, 0.98]) {
    const colBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.16, 0.32),
      sandstoneTrimMat,
    );
    colBase.position.set(px, 0.3, 2.24);
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 2.12, 12),
      warmSandstoneMat,
    );
    col.position.set(px, 1.42, 2.24);
    const colCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.32),
      sandstoneTrimMat,
    );
    colCap.position.set(px, 2.5, 2.24);
    fossilCenterGroup.add(colBase, col, colCap);
  }
  const porticoDeck = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.2, 0.94),
    warmSandstoneMat,
  );
  porticoDeck.position.set(0, 2.64, PORTICO_Z);
  const porticoGableBack = new THREE.Mesh(
    buildGablePrism(2.54, 0.82, 0.84),
    creamWallMat,
  );
  porticoGableBack.position.set(0, 2.71, PORTICO_Z);
  const porticoGableRoof = new THREE.Mesh(
    buildGablePrism(2.78, 0.9, 0.94),
    slateRoofMat,
  );
  porticoGableRoof.position.set(0, 2.76, PORTICO_Z);
  const porticoFrontFace = new THREE.Mesh(
    buildGablePrism(2.38, 0.74, 0.08),
    creamWallMat,
  );
  porticoFrontFace.position.set(0, 2.71, PORTICO_Z + 0.49);
  fossilCenterGroup.add(porticoDeck, porticoGableBack, porticoGableRoof, porticoFrontFace);

  // Framed Oak & Amber-Glass Double Entrance Door
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 2.06, 0.12),
    woodDarkMat,
  );
  doorFrame.position.set(0, 1.27, 1.58);
  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 1.82, 0.14),
    warmWindowGlowMat,
  );
  doorGlass.position.set(0, 1.26, 1.59);
  const doorMullion = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 1.84, 0.16),
    woodDarkMat,
  );
  doorMullion.position.set(0, 1.26, 1.6);
  fossilCenterGroup.add(doorFrame, doorGlass, doorMullion);

  // Sculpted Golden Ammonite Crest mounted strictly IN FRONT of Portico Fascia (z = 2.48..2.60 — ZERO piercing!)
  const crestMedallion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20),
    slateDarkMat,
  );
  crestMedallion.rotation.x = Math.PI / 2;
  crestMedallion.position.set(0, 3.06, PORTICO_Z + 0.5);
  const crestOuterRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.33, 0.036, 8, 24),
    goldTrimMat,
  );
  crestOuterRim.position.set(0, 3.06, PORTICO_Z + 0.54);
  const ammoniteOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.055, 8, 18, Math.PI * 1.65),
    goldTrimMat,
  );
  ammoniteOuter.position.set(0, 3.06, PORTICO_Z + 0.56);
  const ammoniteInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.038, 7, 14, Math.PI * 1.5),
    brassMat,
  );
  ammoniteInner.rotation.z = 0.7;
  ammoniteInner.position.set(0, 3.06, PORTICO_Z + 0.57);
  fossilCenterGroup.add(crestMedallion, crestOuterRim, ammoniteOuter, ammoniteInner);

  // Detailed Side Display Windows + Flower Window Boxes + Shutters
  for (const sx of [-1.72, 1.72]) {
    const winTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 1.18, 0.1),
      woodDarkMat,
    );
    winTrim.position.set(sx, 1.65, 1.57);
    const winGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 1.0, 0.12),
      warmWindowGlowMat,
    );
    winGlow.position.set(sx, 1.65, 1.58);
    const winSill = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.09, 0.22),
      sandstoneTrimMat,
    );
    winSill.position.set(sx, 1.03, 1.64);
    const winBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.16, 0.2),
      terracottaMat,
    );
    winBox.position.set(sx, 1.15, 1.67);
    for (const [fx, fc] of [
      [-0.24, '#FB7185'],
      [0, '#FFFFFF'],
      [0.24, '#FBBF24'],
    ] as [number, string][]) {
      const fLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), leafDarkMat);
      fLeaf.position.set(sx + fx, 1.24, 1.68);
      const fPetal = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 6, 5),
        createToonMaterial(fc),
      );
      fPetal.position.set(sx + fx, 1.31, 1.69);
      fossilCenterGroup.add(fLeaf, fPetal);
    }
    fossilCenterGroup.add(winTrim, winGlow, winSill, winBox);
  }

  // Twin Illuminated Outdoor Fossil Vitrines (Snail Fossil Left, Clam Fossil Right)
  for (const side of [-1, 1]) {
    const vx = side * 1.92;
    const vz = 2.18;
    const pedBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.16, 0.68),
      sandstoneTrimMat,
    );
    pedBase.position.set(vx, 0.3, vz);
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.72, 10),
      warmSandstoneMat,
    );
    ped.position.set(vx, 0.74, vz);
    const pedCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.08, 0.6),
      sandstoneTrimMat,
    );
    pedCap.position.set(vx, 1.12, vz);
    const vitrine = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.5, 0.52),
      new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.36,
      }),
    );
    vitrine.position.set(vx, 1.4, vz);
    const sample =
      side < 0
        ? new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.048, 8, 16), goldTrimMat)
        : new THREE.Mesh(
            new THREE.CylinderGeometry(0.17, 0.07, 0.07, 12, 1, false, -1.2, 2.4),
            createToonMaterial('#F7E8D0'),
          );
    sample.position.set(vx, 1.35, vz);
    fossilCenterGroup.add(pedBase, ped, pedCap, vitrine, sample);
  }

  const fossilHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 5.2, 4.5),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  fossilHitBox.position.y = 2.5;
  fossilCenterGroup.add(fossilHitBox);

  boxColliders.push({
    minX: FOSSIL_X - 2.75,
    maxX: FOSSIL_X + 2.75,
    minZ: FOSSIL_Z - 2.0,
    maxZ: FOSSIL_Z + 2.55,
  });

  const fossilCenterAnchor: WestParkLandmarkAnchor = {
    id: 'fossil-center',
    title: 'Trung tâm Hóa thạch',
    x: FOSSIL_X,
    y: plateauY + 5.1,
    z: FOSSIL_Z + 1.5,
    groundX: FOSSIL_X,
    groundZ: FOSSIL_Z + 3.45,
  };
  const fossilCenterRayTargets: THREE.Object3D[] = [fossilBody, fossilHitBox, doorGlass];

  // ---------------------------------------------------------------------------
  // 4. ĐU QUAY ĐÁM MÂY NGOÀI RÌA VÁCH ĐÁ (8 Spacious Rideable Cloud Balloon Gondolas!)
  //    Center (-16.2, -13.8), rotY = 0 — perched along the South Cliff Rim
  //    overlooking Lower Sky Island. 8 spacious open-air gondolas so riders fit cleanly
  //    without clipping, boardable right from the viewing deck!
  // ---------------------------------------------------------------------------
  const FERRIS_X = -16.2;
  const FERRIS_Z = -13.8;
  const HUB_HEIGHT = 7.25;
  const WHEEL_RADIUS = 5.05;
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(FERRIS_X, plateauY, FERRIS_Z);
  parkGroup.add(ferrisGroup);

  const steelBlueMat = createToonMaterial('#2563EB');
  const steelNavyMat = createToonMaterial('#1E3A8A');
  const whiteSteelMat = createToonMaterial('#F8FAFC');
  const pastelSkyMat = createToonMaterial('#38BDF8');
  const pastelCoralMat = createToonMaterial('#FB7185');
  const pastelButterMat = createToonMaterial('#FBBF24');
  const pastelMintMat = createToonMaterial('#34D399');
  const cabinHullCreamMat = createToonMaterial('#FFF8EC');
  const cabinCushionMat = createToonMaterial('#FDE68A');
  const gondolaPaletteMats = [
    pastelSkyMat,
    pastelCoralMat,
    pastelButterMat,
    pastelMintMat,
  ];

  // Flush Stone Cliffside Viewing Promenade (buried slightly below terrain to prevent Z-fighting)
  const ferrisDeckBorder = new THREE.Mesh(
    new THREE.BoxGeometry(7.25, 0.1, 4.35),
    stoneCurbMat,
  );
  ferrisDeckBorder.position.set(0, 0.0, -0.35);
  const ferrisDeckApron = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 0.1, 4.1),
    stonePathMat,
  );
  ferrisDeckApron.position.set(0, 0.03, -0.35);
  ferrisGroup.add(ferrisDeckBorder, ferrisDeckApron);

  // Decorative Cliffside Safety Balustrade right along South Cliff Overlook (+Z = +1.56)
  const cliffRailSpan = 5.6;
  for (let i = -3; i <= 3; i++) {
    const rx = (i / 3) * (cliffRailSpan * 0.5);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.92, 8),
      brassMat,
    );
    post.position.set(rx, 0.5, 1.56);
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 6),
      goldTrimMat,
    );
    finial.position.set(rx, 1.0, 1.56);
    ferrisGroup.add(post, finial);
  }
  const cliffTopRail = new THREE.Mesh(
    new THREE.BoxGeometry(cliffRailSpan, 0.075, 0.075),
    whiteSteelMat,
  );
  cliffTopRail.position.set(0, 0.94, 1.56);
  const cliffGlassPane = new THREE.Mesh(
    new THREE.BoxGeometry(cliffRailSpan - 0.16, 0.62, 0.04),
    new THREE.MeshBasicMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.35,
    }),
  );
  cliffGlassPane.position.set(0, 0.52, 1.56);
  ferrisGroup.add(cliffTopRail, cliffGlassPane);

  // Cute Ticket Kiosk neatly offset on East wing apron (ZERO clipping with A-frame legs!)
  const BOOTH_X = 4.65;
  const BOOTH_Z = -1.25;
  const boothPad = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.12, 1.48),
    stoneCurbMat,
  );
  boothPad.position.set(BOOTH_X, 0.02, BOOTH_Z);
  const ticketBooth = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 1.5, 1.05),
    creamWallMat,
  );
  ticketBooth.position.set(BOOTH_X, 0.83, BOOTH_Z);
  const ticketTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.14, 1.15),
    steelBlueMat,
  );
  ticketTrim.position.set(BOOTH_X, 1.59, BOOTH_Z);
  const ticketCounter = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.1, 0.28),
    woodWarmMat,
  );
  ticketCounter.position.set(BOOTH_X, 0.93, BOOTH_Z - 0.6);
  const ticketWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.54, 0.12),
    warmWindowGlowMat,
  );
  ticketWindow.position.set(BOOTH_X, 1.23, BOOTH_Z - 0.5);
  const ticketRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.05, 0.62, 4),
    pastelCoralMat,
  );
  ticketRoof.rotation.y = Math.PI / 4;
  ticketRoof.position.set(BOOTH_X, 1.95, BOOTH_Z);
  ferrisGroup.add(
    boothPad,
    ticketBooth,
    ticketTrim,
    ticketCounter,
    ticketWindow,
    ticketRoof,
  );

  // Twin Outer Steel A-Frame Towers spanning cleanly over wide boarding deck
  const legSpreadX = 3.35;
  const legSpreadZ = 1.56;
  const hubAxleHalfZ = 1.02;
  const rimHalfZ = 0.58;
  const buildLegStrut = (
    bx: number,
    bz: number,
    tx: number,
    tz: number,
    addTie = false,
  ) => {
    const start = new THREE.Vector3(bx, 0.14, bz);
    const end = new THREE.Vector3(tx, HUB_HEIGHT, tz);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();

    const lowerLen = len * 0.38;
    const lowerMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.21, lowerLen, 10),
      steelBlueMat,
    );
    const collarMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.14, 10),
      goldTrimMat,
    );
    const upperMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.155, len - lowerLen + 0.06, 10),
      whiteSteelMat,
    );
    const midLower = new THREE.Vector3().lerpVectors(start, end, 0.19);
    const collarPos = new THREE.Vector3().lerpVectors(start, end, 0.38);
    const midUpper = new THREE.Vector3().lerpVectors(start, end, 0.69);
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      up,
      dir.clone().normalize(),
    );
    lowerMesh.position.copy(midLower);
    lowerMesh.quaternion.copy(quat);
    collarMesh.position.copy(collarPos);
    collarMesh.quaternion.copy(quat);
    upperMesh.position.copy(midUpper);
    upperMesh.quaternion.copy(quat);

    const footing = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.3, 0.58),
      stoneCurbMat,
    );
    footing.position.set(bx, 0.11, bz);
    ferrisGroup.add(lowerMesh, collarMesh, upperMesh, footing);

    if (addTie) {
      const bracePos = new THREE.Vector3().lerpVectors(start, end, 0.44);
      const brace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, Math.abs(bz) * 1.38, 8),
        steelBlueMat,
      );
      brace.rotation.x = Math.PI / 2;
      brace.position.set(bracePos.x, bracePos.y, 0);
      ferrisGroup.add(brace);
    }
  };

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      buildLegStrut(
        sx * legSpreadX,
        sz * legSpreadZ,
        0,
        sz * hubAxleHalfZ,
        sz === 1,
      );
    }
    boxColliders.push({
      minX: FERRIS_X + sx * legSpreadX - 0.36,
      maxX: FERRIS_X + sx * legSpreadX + 0.36,
      minZ: FERRIS_Z - legSpreadZ - 0.36,
      maxZ: FERRIS_Z + legSpreadZ + 0.36,
    });
  }
  boxColliders.push({
    minX: FERRIS_X + BOOTH_X - 0.72,
    maxX: FERRIS_X + BOOTH_X + 0.72,
    minZ: FERRIS_Z + BOOTH_Z - 0.68,
    maxZ: FERRIS_Z + BOOTH_Z + 0.68,
  });
  boxColliders.push({
    minX: FERRIS_X - 2.9,
    maxX: FERRIS_X + 2.9,
    minZ: FERRIS_Z + 1.42,
    maxZ: FERRIS_Z + 1.72,
  });

  // Hub axle & illuminated cloud-star medallions
  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, hubAxleHalfZ * 2.25, 16),
    whiteSteelMat,
  );
  axle.rotation.x = Math.PI / 2;
  axle.position.set(0, HUB_HEIGHT, 0);
  ferrisGroup.add(axle);

  for (const sz of [-1, 1]) {
    const hubOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.72, 0.16, 20),
      steelNavyMat,
    );
    hubOuter.rotation.x = Math.PI / 2;
    hubOuter.position.set(0, HUB_HEIGHT, sz * (hubAxleHalfZ + 0.08));
    const hubDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 0.19, 20),
      skyBlueMat,
    );
    hubDisk.rotation.x = Math.PI / 2;
    hubDisk.position.set(0, HUB_HEIGHT, sz * (hubAxleHalfZ + 0.09));
    // Cute puffy cloud emblem on hub face
    for (const [cx, cy, cr] of [
      [0, 0.05, 0.24],
      [-0.19, -0.02, 0.17],
      [0.19, -0.02, 0.17],
    ] as [number, number, number][]) {
      const hCloud = new THREE.Mesh(
        new THREE.SphereGeometry(cr, 9, 7),
        cloudPearlMat,
      );
      hCloud.scale.set(1.05, 0.85, 0.42);
      hCloud.position.set(cx, HUB_HEIGHT + cy, sz * (hubAxleHalfZ + 0.21));
      ferrisGroup.add(hCloud);
    }
    const hubStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      goldTrimMat,
    );
    hubStar.scale.set(1, 1, 0.5);
    hubStar.position.set(0, HUB_HEIGHT + 0.34, sz * (hubAxleHalfZ + 0.22));
    ferrisGroup.add(hubOuter, hubDisk, hubStar);
  }

  // Spacious 8-Cabin Rotating Cloud Wheel Truss & Rideable Cloud Balloon Gondolas
  const ferrisWheelPivot = new THREE.Group();
  ferrisWheelPivot.position.set(0, HUB_HEIGHT, 0);
  ferrisGroup.add(ferrisWheelPivot);

  for (const rz of [-rimHalfZ, rimHalfZ]) {
    const outerRim = new THREE.Mesh(
      new THREE.TorusGeometry(WHEEL_RADIUS, 0.085, 8, 48),
      whiteSteelMat,
    );
    outerRim.position.z = rz;
    const midRim = new THREE.Mesh(
      new THREE.TorusGeometry(WHEEL_RADIUS - 0.52, 0.055, 8, 40),
      skyBlueMat,
    );
    midRim.position.z = rz;
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(WHEEL_RADIUS * 0.48, 0.045, 7, 28),
      goldTrimMat,
    );
    innerRing.position.z = rz;
    ferrisWheelPivot.add(outerRim, midRim, innerRing);
  }

  const GONDOLA_COUNT = 8;
  const gondolas: THREE.Group[] = [];
  const seatAnchors: THREE.Object3D[] = [];
  const spokeGeo = new THREE.CylinderGeometry(0.036, 0.036, WHEEL_RADIUS * 2, 6);
  const trussGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.62, 5);
  const rungGeo = new THREE.CylinderGeometry(0.036, 0.036, rimHalfZ * 2 + 0.06, 8);
  const rimBulbGeo = new THREE.SphereGeometry(0.078, 7, 5);
  const balloonGeo = new THREE.SphereGeometry(0.46, 14, 10);
  const stripeRingGeo = new THREE.SphereGeometry(0.468, 14, 10, 0, Math.PI * 0.44);
  const cloudRingPuffGeo = new THREE.SphereGeometry(0.145, 8, 6);
  const canopyCrownGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const rodGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.38, 6);

  for (let i = 0; i < GONDOLA_COUNT; i++) {
    const angle = (i / GONDOLA_COUNT) * Math.PI * 2;
    const attachR = WHEEL_RADIUS - 0.16;
    const gx = Math.cos(angle) * attachR;
    const gy = Math.sin(angle) * attachR;

    if (i < GONDOLA_COUNT / 2) {
      for (const rz of [-rimHalfZ, rimHalfZ]) {
        const spoke = new THREE.Mesh(spokeGeo, whiteSteelMat);
        spoke.rotation.z = angle;
        spoke.position.z = rz;
        ferrisWheelPivot.add(spoke);
      }
    }

    // Diagonal truss struts + warm fairy light bulbs on each outer spoke & midpoint
    for (const stepAngle of [angle, angle + Math.PI / GONDOLA_COUNT]) {
      for (const rz of [-rimHalfZ, rimHalfZ]) {
        const truss = new THREE.Mesh(trussGeo, steelBlueMat);
        truss.position.set(
          Math.cos(stepAngle) * (WHEEL_RADIUS - 0.28),
          Math.sin(stepAngle) * (WHEEL_RADIUS - 0.28),
          rz,
        );
        truss.rotation.z = stepAngle + 0.45;
        const bulb = new THREE.Mesh(rimBulbGeo, lanternGlowMat);
        bulb.position.set(
          Math.cos(stepAngle) * WHEEL_RADIUS,
          Math.sin(stepAngle) * WHEEL_RADIUS,
          rz + (rz > 0 ? 0.075 : -0.075),
        );
        ferrisWheelPivot.add(truss, bulb);
      }
    }

    const crossBar = new THREE.Mesh(rungGeo, whiteSteelMat);
    crossBar.rotation.x = Math.PI / 2;
    crossBar.position.set(gx, gy, 0);
    ferrisWheelPivot.add(crossBar);

    // Spacious Open-Air Cloud Hot-Air-Balloon Gondola (1.06m wide x 0.90m deep, extra headroom for tall bunny ears!)
    const gondola = new THREE.Group();
    gondola.position.set(gx, gy, 0);
    const colorMat = gondolaPaletteMats[i % gondolaPaletteMats.length];

    // High pastel striped balloon canopy (bottom sits at y = -0.18, generous clearance above tall bunny ears!)
    const canopy = new THREE.Mesh(balloonGeo, whiteSteelMat);
    canopy.scale.set(1.14, 0.94, 1.06);
    canopy.position.y = 0.26;
    const crown = new THREE.Mesh(canopyCrownGeo, goldTrimMat);
    crown.position.y = 0.71;
    gondola.add(canopy, crown);

    for (let s = 0; s < 2; s++) {
      const band = new THREE.Mesh(stripeRingGeo, colorMat);
      band.scale.set(1.14, 0.94, 1.06);
      band.rotation.y = s * Math.PI + 0.4;
      band.position.y = 0.26;
      gondola.add(band);
    }

    // Fluffy miniature cloud trim encircling balloon rim
    for (let c = 0; c < 8; c++) {
      const ca = (c / 8) * Math.PI * 2;
      const puff = new THREE.Mesh(cloudRingPuffGeo, cloudPearlMat);
      puff.scale.set(1.1, 0.72, 1.1);
      puff.position.set(Math.cos(ca) * 0.46, 0.0, Math.sin(ca) * 0.42);
      gondola.add(puff);
    }

    // 4 Wide Outer Corner Suspension Brass Rods (zero clipping with seated rider!)
    for (const sx of [-0.47, 0.47]) {
      for (const sz of [-0.39, 0.39]) {
        const rod = new THREE.Mesh(rodGeo, brassMat);
        rod.position.set(sx, -0.68, sz);
        gondola.add(rod);
      }
    }

    // Spacious Cabin Deck, Curved Pastel Trim, Side Walls, Rear Backrest & Open +Z Scenic Glass
    const cabinFloor = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.08, 0.9),
      woodWarmMat,
    );
    cabinFloor.position.y = -1.86;
    const cabinOuterTrim = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.14, 0.96),
      colorMat,
    );
    cabinOuterTrim.position.y = -1.83;

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.48, 0.07),
      cabinHullCreamMat,
    );
    backWall.position.set(0, -1.58, -0.415);
    const backRail = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.06, 0.1),
      whiteSteelMat,
    );
    backRail.position.set(0, -1.34, -0.415);

    for (const sx of [-0.495, 0.495]) {
      const sidePanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.44, 0.88),
        colorMat,
      );
      sidePanel.position.set(sx, -1.6, 0);
      const sideRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.06, 0.92),
        whiteSteelMat,
      );
      sideRail.position.set(sx, -1.36, 0);
      gondola.add(sidePanel, sideRail);
    }

    // Open +Z Panoramic Safety Glass facing Lower Sky Island
    const frontGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.34, 0.04),
      new THREE.MeshBasicMaterial({
        color: '#BAE6FD',
        transparent: true,
        opacity: 0.42,
      }),
    );
    frontGlass.position.set(0, -1.56, 0.42);
    const frontTopRail = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.055, 0.075),
      whiteSteelMat,
    );
    frontTopRail.position.set(0, -1.37, 0.42);

    // Plush Seat Bench & Pillow (cushion top at y = -1.58, matching sit pelvisY at anchor y = -1.78!)
    const seatBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.14, 0.48),
      cabinHullCreamMat,
    );
    seatBase.position.set(0, -1.75, -0.05);
    const seatCushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.09, 0.46),
      cabinCushionMat,
    );
    seatCushion.position.set(0, -1.63, -0.04);
    const backPillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.24, 0.1),
      cabinCushionMat,
    );
    backPillow.position.set(0, -1.48, -0.31);

    // Seat anchor positioned so seated character faces +Z South over Lower Island with zero overlap
    const seatAnchor = new THREE.Object3D();
    seatAnchor.position.set(0, -1.78, 0.02);

    gondola.add(
      cabinOuterTrim,
      cabinFloor,
      backWall,
      backRail,
      frontGlass,
      frontTopRail,
      seatBase,
      seatCushion,
      backPillow,
      seatAnchor,
    );

    ferrisWheelPivot.add(gondola);
    gondolas.push(gondola);
    seatAnchors.push(seatAnchor);
  }

  let currentWheelAngle = 0;
  let activeFerrisGondolaIdx = 0;
  let ferrisOccupied = false;

  const ferrisSeat: WestParkFerrisSeatHandle = {
    id: FERRIS_SEAT_ID,
    label: 'Ngồi Đu Quay Mây',
    color: '#0EA5E9',
    x: FERRIS_X,
    y: plateauY + 1.0,
    z: FERRIS_Z - 0.15,
    yaw: 0,
    setOccupied: (occ: boolean) => {
      if (occ && !ferrisOccupied) {
        let bestIdx = 0;
        let minSin = Infinity;
        for (let i = 0; i < GONDOLA_COUNT; i++) {
          const baseA = (i / GONDOLA_COUNT) * Math.PI * 2;
          const s = Math.sin(baseA + currentWheelAngle);
          if (s < minSin) {
            minSin = s;
            bestIdx = i;
          }
        }
        activeFerrisGondolaIdx = bestIdx;
      }
      ferrisOccupied = occ;
    },
    getWorldPose: (outPos: THREE.Vector3) => {
      gondolas[activeFerrisGondolaIdx].updateMatrixWorld(true);
      seatAnchors[activeFerrisGondolaIdx].getWorldPosition(outPos);
      return 0;
    },
    getDismountPos: () => ({
      x: FERRIS_X,
      y: plateauY + 0.08,
      z: FERRIS_Z - 0.35,
    }),
  };

  const ferrisHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 6.0, 3.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  ferrisHitBox.position.set(0, 3.0, 0);
  ferrisGroup.add(ferrisHitBox);

  const ferrisWheelAnchor: WestParkLandmarkAnchor = {
    id: 'ferris-wheel',
    title: 'Đu Quay Đảo Mây',
    x: FERRIS_X,
    y: plateauY + 2.85,
    z: FERRIS_Z + 0.65,
    groundX: FERRIS_X,
    groundZ: FERRIS_Z + 0.25,
  };
  const ferrisWheelRayTargets: THREE.Object3D[] = [
    ferrisDeckApron,
    ticketBooth,
    ferrisHitBox,
    cliffTopRail,
  ];

  // ---------------------------------------------------------------------------
  // 5. THÁP QUAN SÁT THIÊN VĂN SIÊU CAO + THANG MÁY NGOÀI TRỜI
  //    Tower Center (-25.8, -23.0), Summit Deck Y = plateauY + 30.0 (41.4m!),
  //    Outdoor Panoramic Elevator at (-21.85, -23.0) facing East (+X) onto wide E-W Avenue!
  // ---------------------------------------------------------------------------
  const OBS_X = -25.8;
  const OBS_Z = -23.0;
  const TOWER_REL_HEIGHT = 30.0;
  const DECK_Y = plateauY + TOWER_REL_HEIGHT;
  const ELEV_X = -21.85;
  const ELEV_Z = -23.0;

  const obsGroup = new THREE.Group();
  obsGroup.position.set(OBS_X, plateauY, OBS_Z);
  parkGroup.add(obsGroup);

  const towerStoneMat = createToonMaterial('#EFE7D6');

  // Stepped Octagonal Observatory Plaza Plinth
  const plinthA = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.74, 0.58, 8),
    stoneCurbMat,
  );
  plinthA.position.y = 0.23;
  const plinthB = new THREE.Mesh(
    new THREE.CylinderGeometry(2.22, 2.38, 0.85, 8),
    towerStoneMat,
  );
  plinthB.position.y = 0.94;
  obsGroup.add(plinthA, plinthB);

  const tierSpecs: [number, number, number, number][] = [
    [1.35, 8.8, 2.08, 1.9],
    [8.8, 16.2, 1.9, 1.76],
    [16.2, 23.2, 1.76, 1.64],
    [23.2, TOWER_REL_HEIGHT - 0.15, 1.64, 1.54],
  ];
  for (const [y0, y1, rBot, rTop] of tierSpecs) {
    const h = y1 - y0;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, h, 12),
      creamWallMat,
    );
    shaft.position.y = y0 + h * 0.5;
    obsGroup.add(shaft);

    const cornice = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop + 0.28, rTop + 0.12, 0.42, 12),
      cobaltMat,
    );
    cornice.position.y = y1;
    const goldLip = new THREE.Mesh(
      new THREE.TorusGeometry(rTop + 0.24, 0.065, 6, 20),
      brassMat,
    );
    goldLip.rotation.x = Math.PI / 2;
    goldLip.position.y = y1 + 0.18;
    obsGroup.add(cornice, goldLip);
  }

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const rib = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, TOWER_REL_HEIGHT - 1.5, 6),
      brassMat,
    );
    rib.position.set(
      Math.cos(ang) * 1.76,
      1.35 + (TOWER_REL_HEIGHT - 1.5) * 0.5,
      Math.sin(ang) * 1.76,
    );
    obsGroup.add(rib);
  }

  for (const wy of [4.6, 11.8, 19.2, 26.2]) {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 1.18, 0.14),
        lanternGlowMat,
      );
      win.position.set(Math.cos(ang) * 1.84, wy, Math.sin(ang) * 1.84);
      win.rotation.y = -ang + Math.PI / 2;
      obsGroup.add(win);
    }
  }

  // Wide Walkable Panoramic Summit Observation Deck
  const DECK_RADIUS = 3.45;
  const deckCorbel = new THREE.Mesh(
    new THREE.CylinderGeometry(DECK_RADIUS, 1.62, 0.95, 24),
    cobaltMat,
  );
  deckCorbel.position.y = TOWER_REL_HEIGHT - 0.48;
  const deckSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(DECK_RADIUS, DECK_RADIUS, 0.26, 28),
    stonePathMat,
  );
  deckSlab.position.y = TOWER_REL_HEIGHT - 0.08;
  const deckRim = new THREE.Mesh(
    new THREE.TorusGeometry(DECK_RADIUS - 0.06, 0.09, 8, 32),
    brassMat,
  );
  deckRim.rotation.x = Math.PI / 2;
  deckRim.position.y = TOWER_REL_HEIGHT + 0.04;
  obsGroup.add(deckCorbel, deckSlab, deckRim);

  const GUARD_R = 3.22;
  const RAIL_POST_COUNT = 20;
  for (let i = 0; i < RAIL_POST_COUNT; i++) {
    const ang = (i / RAIL_POST_COUNT) * Math.PI * 2;
    if (Math.cos(ang) > 0.92) continue;
    const px = Math.cos(ang) * GUARD_R;
    const pz = Math.sin(ang) * GUARD_R;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.055, 0.92, 6),
      brassMat,
    );
    post.position.set(px, TOWER_REL_HEIGHT + 0.48, pz);
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 6),
      goldTrimMat,
    );
    finial.position.set(px, TOWER_REL_HEIGHT + 0.96, pz);
    obsGroup.add(post, finial);
  }
  const railArcLen = Math.PI * 1.72;
  const topRail = new THREE.Mesh(
    new THREE.TorusGeometry(GUARD_R, 0.048, 7, 32, railArcLen),
    whiteSteelMat,
  );
  topRail.rotation.x = Math.PI / 2;
  topRail.rotation.z = 0.44;
  topRail.position.y = TOWER_REL_HEIGHT + 0.9;
  const midRail = new THREE.Mesh(
    new THREE.TorusGeometry(GUARD_R, 0.032, 6, 32, railArcLen),
    brassMat,
  );
  midRail.rotation.x = Math.PI / 2;
  midRail.rotation.z = 0.44;
  midRail.position.y = TOWER_REL_HEIGHT + 0.48;
  obsGroup.add(topRail, midRail);

  // Astronomical Dome + Detailed Brass Refractor Telescope + Star Chart Lectern
  const domeDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.44, 1.35, 18),
    creamWallMat,
  );
  domeDrum.position.y = TOWER_REL_HEIGHT + 0.68;
  const domeCupola = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    deepIndigoMat,
  );
  domeCupola.position.y = TOWER_REL_HEIGHT + 1.32;
  const domeBelt = new THREE.Mesh(
    new THREE.TorusGeometry(1.4, 0.07, 8, 24),
    brassMat,
  );
  domeBelt.rotation.x = Math.PI / 2;
  domeBelt.position.y = TOWER_REL_HEIGHT + 1.34;

  const telescopeGroup = new THREE.Group();
  telescopeGroup.position.set(0.45, TOWER_REL_HEIGHT + 1.95, 0.35);
  telescopeGroup.rotation.set(0.48, 0.35, -0.52);
  const scopeBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.13, 1.95, 12),
    brassMat,
  );
  const scopeLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.26, 12),
    glassSkyMat,
  );
  scopeLens.position.y = 0.96;
  telescopeGroup.add(scopeBarrel, scopeLens);
  obsGroup.add(domeDrum, domeCupola, domeBelt, telescopeGroup);

  // Cantilevered Skybridge connecting Summit Deck to Elevator
  const skyBridge = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.22, 1.68),
    stonePathMat,
  );
  skyBridge.position.set(OBS_X + 3.45, DECK_Y - 0.08, OBS_Z);
  parkGroup.add(skyBridge);
  for (const sz of [-0.78, 0.78]) {
    const sbRail = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.07, 0.07),
      brassMat,
    );
    sbRail.position.set(OBS_X + 3.45, DECK_Y + 0.88, OBS_Z + sz);
    parkGroup.add(sbRail);
  }

  // Outdoor Open-Air Panoramic Elevator Shaft & Cabin at (ELEV_X, ELEV_Z)
  const elevShaftGroup = new THREE.Group();
  elevShaftGroup.position.set(ELEV_X, plateauY, ELEV_Z);
  parkGroup.add(elevShaftGroup);

  const SHAFT_HALF = 0.86;
  const SHAFT_TOP_H = TOWER_REL_HEIGHT + 2.4;
  for (const sx of [-SHAFT_HALF, SHAFT_HALF]) {
    for (const sz of [-SHAFT_HALF, SHAFT_HALF]) {
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.085, SHAFT_TOP_H, 8),
        cobaltMat,
      );
      mast.position.set(sx, SHAFT_TOP_H * 0.5, sz);
      elevShaftGroup.add(mast);
    }
  }
  for (let h = 2.6; h <= SHAFT_TOP_H; h += 2.6) {
    const ringBarBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.08, SHAFT_HALF * 2),
      whiteSteelMat,
    );
    ringBarBack.position.set(-SHAFT_HALF, h, 0);
    elevShaftGroup.add(ringBarBack);
    for (const sz of [-SHAFT_HALF, SHAFT_HALF]) {
      const sideBar = new THREE.Mesh(
        new THREE.BoxGeometry(SHAFT_HALF * 2, 0.08, 0.07),
        whiteSteelMat,
      );
      sideBar.position.set(0, h, sz);
      elevShaftGroup.add(sideBar);
    }
  }
  const shaftCap = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.24, 2.05),
    cobaltMat,
  );
  shaftCap.position.y = SHAFT_TOP_H + 0.1;
  const shaftFinial = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    lanternGlowMat,
  );
  shaftFinial.position.y = SHAFT_TOP_H + 0.52;
  elevShaftGroup.add(shaftCap, shaftFinial);

  const bottomLanding = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.12, 2.05),
    stonePathMat,
  );
  bottomLanding.position.set(0.28, 0.06, 0);
  const callStand = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 1.05, 0.22),
    cobaltMat,
  );
  callStand.position.set(1.08, 0.52, 1.02);
  const callOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 6),
    lanternGlowMat,
  );
  callOrb.position.set(1.08, 1.1, 1.02);
  elevShaftGroup.add(bottomLanding, callStand, callOrb);

  const cabinGroup = new THREE.Group();
  cabinGroup.position.set(0, 0.14, 0);
  elevShaftGroup.add(cabinGroup);

  const cabinFloor = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.14, 1.52),
    woodWarmMat,
  );
  const cabinRoof = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.14, 1.58),
    cobaltMat,
  );
  cabinRoof.position.y = 2.18;
  const cabinDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    goldTrimMat,
  );
  cabinDome.position.y = 2.25;
  const cabinLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 6),
    lanternGlowMat,
  );
  cabinLantern.position.y = 2.02;
  cabinGroup.add(cabinFloor, cabinRoof, cabinDome, cabinLantern);

  for (const cx of [-0.68, 0.68]) {
    for (const cz of [-0.68, 0.68]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 2.15, 8),
        brassMat,
      );
      post.position.set(cx, 1.1, cz);
      cabinGroup.add(post);
    }
  }
  const glassRailMat = new THREE.MeshBasicMaterial({
    color: '#BAE6FD',
    transparent: true,
    opacity: 0.45,
  });
  for (const sz of [-0.7, 0.7]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.85, 0.05), glassRailMat);
    panel.position.set(0, 0.5, sz);
    cabinGroup.add(panel);
  }
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 1.36), glassRailMat);
  backPanel.position.set(-0.7, 0.5, 0);
  cabinGroup.add(backPanel);

  circleColliders.push({ x: OBS_X, z: OBS_Z, radius: 2.55 });
  circleColliders.push({ x: ELEV_X + 1.08, z: ELEV_Z + 1.02, radius: 0.25 });

  const obsHitBox = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 2.4, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  obsHitBox.position.y = 1.2;
  cabinGroup.add(obsHitBox);

  let currentElevT = 0;
  const setElevatorProgress = (t: number) => {
    currentElevT = THREE.MathUtils.clamp(t, 0, 1);
    cabinGroup.position.y = 0.14 + currentElevT * (TOWER_REL_HEIGHT - 0.14);
  };

  const elevatorInfo: ObservatoryElevatorInfo = {
    towerCenterX: OBS_X,
    towerCenterZ: OBS_Z,
    deckY: DECK_Y,
    baseY: plateauY,
    cabinX: ELEV_X,
    cabinZ: ELEV_Z,
    boardBottomX: ELEV_X + 1.22,
    boardBottomZ: ELEV_Z,
    boardTopX: OBS_X + 2.45,
    boardTopZ: OBS_Z,
    labelPosBottom: new THREE.Vector3(ELEV_X + 0.45, plateauY + 2.55, ELEV_Z),
    labelPosTop: new THREE.Vector3(ELEV_X, DECK_Y + 2.1, ELEV_Z),
    rayTargets: [cabinFloor, cabinRoof, obsHitBox, callStand],
    setProgress: setElevatorProgress,
    getCabinY: () => plateauY + cabinGroup.position.y + 0.08,
    getGroundHeight: (x: number, z: number, currentY: number) => {
      if (currentY < DECK_Y - 3.5) return null;
      const distTower = Math.hypot(x - OBS_X, z - OBS_Z);
      const onSkyBridge =
        x >= OBS_X + 1.2 &&
        x <= ELEV_X + 0.55 &&
        Math.abs(z - OBS_Z) <= 0.92;
      if (distTower <= DECK_RADIUS + 0.25 || onSkyBridge) {
        return DECK_Y;
      }
      return null;
    },
    resolveSummitCollision: (x: number, z: number, actorRadius: number) => {
      let rx = x;
      let rz = z;
      const onSkyBridgeArea =
        rx >= OBS_X + 1.9 && Math.abs(rz - OBS_Z) <= 0.72;
      if (onSkyBridgeArea) {
        rx = Math.min(rx, ELEV_X + 0.35 - actorRadius);
        rz = THREE.MathUtils.clamp(
          rz,
          OBS_Z - 0.78 + actorRadius * 0.5,
          OBS_Z + 0.78 - actorRadius * 0.5,
        );
      } else {
        const dx = rx - OBS_X;
        const dz = rz - OBS_Z;
        const d = Math.hypot(dx, dz) || 0.001;
        const maxR = GUARD_R - 0.14 - actorRadius;
        const minR = 1.48 + actorRadius;
        if (d > maxR) {
          rx = OBS_X + (dx / d) * maxR;
          rz = OBS_Z + (dz / d) * maxR;
        } else if (d < minR) {
          rx = OBS_X + (dx / d) * minR;
          rz = OBS_Z + (dz / d) * minR;
        }
      }
      return { x: rx, z: rz };
    },
  };

  // ---------------------------------------------------------------------------
  // 6. BÀN TRÀ 4 NGƯỜI THANH LỊCH CÔNG VIÊN (Refined Neutral Garden Tea Patio)
  //    at (-12.5, -18.8) — spacious walnut & linen armchairs properly proportioned
  //    for the character so sitting looks cozy, tucked-in, and refined!
  // ---------------------------------------------------------------------------
  const TEA_X = -12.5;
  const TEA_Z = -18.8;
  const patioRim = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.66, 0.05, 28),
    stoneCurbMat,
  );
  patioRim.position.set(TEA_X, plateauY + 0.012, TEA_Z);
  const patioDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.4, 0.07, 28),
    stonePathMat,
  );
  patioDeck.position.set(TEA_X, plateauY + 0.025, TEA_Z);
  parkGroup.add(patioRim, patioDeck);

  const teaGroup = new THREE.Group();
  teaGroup.position.set(TEA_X, plateauY + 0.04, TEA_Z);
  parkGroup.add(teaGroup);

  const linenCushionMat = createToonMaterial('#FAF3E3');
  const linenTrimMat = createToonMaterial('#D6C7B2');
  const bronzeIronMat = createToonMaterial('#443B34');
  const walnutMat = createToonMaterial('#6F482D');
  const oakLightMat = createToonMaterial('#A9744A');
  const porcelainMat = createToonMaterial('#FFFDF7');
  const sageCeramicMat = createToonMaterial('#6E9B84');

  // Sculpted Round Garden Tea Table (r = 0.84, top y = 0.78)
  const tableRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.84, 0.08, 24),
    walnutMat,
  );
  tableRim.position.y = 0.74;
  const tableInlay = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.024, 22),
    marbleLightMat,
  );
  tableInlay.position.y = 0.782;
  const tableLaceMat = createToonMaterial('#EFE4CE');
  const tableRunner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.018, 16),
    tableLaceMat,
  );
  tableRunner.position.y = 0.796;
  const tablePed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.17, 0.68, 12),
    bronzeIronMat,
  );
  tablePed.position.y = 0.36;
  const tableFootBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.46, 0.07, 16),
    bronzeIronMat,
  );
  tableFootBase.position.y = 0.035;
  teaGroup.add(tableRim, tableInlay, tableRunner, tablePed, tableFootBase);

  // Teapot + 2-tier dessert stand + 4 matching porcelain saucers & cups
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), sageCeramicMat);
  teapot.scale.set(1.06, 0.86, 1.06);
  teapot.position.set(-0.14, 0.9, 0.08);
  const teapotLid = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), goldTrimMat);
  teapotLid.position.set(-0.14, 1.01, 0.08);
  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.028, 0.14, 6),
    sageCeramicMat,
  );
  spout.position.set(-0.02, 0.92, 0.08);
  spout.rotation.z = -0.78;
  const tierPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8),
    goldTrimMat,
  );
  tierPole.position.set(0.18, 0.94, -0.06);
  const tierBottom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.13, 0.025, 14),
    porcelainMat,
  );
  tierBottom.position.set(0.18, 0.85, -0.06);
  const tierTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.08, 0.022, 12),
    porcelainMat,
  );
  tierTop.position.set(0.18, 0.99, -0.06);
  const scone = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 6),
    createToonMaterial('#E2A35E'),
  );
  scone.scale.set(1.1, 0.72, 1.1);
  scone.position.set(0.18, 1.02, -0.06);
  teaGroup.add(teapot, teapotLid, spout, tierPole, tierBottom, tierTop, scone);

  const saucerGeo = new THREE.CylinderGeometry(0.082, 0.064, 0.018, 12);
  const cupGeo = new THREE.CylinderGeometry(0.046, 0.032, 0.064, 10);
  const teaSeats: PicnicSeatInfo[] = [];
  const teaSeatIds: number[] = [];

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const saucer = new THREE.Mesh(saucerGeo, porcelainMat);
    saucer.position.set(Math.cos(a) * 0.54, 0.8, Math.sin(a) * 0.54);
    const cup = new THREE.Mesh(cupGeo, sageCeramicMat);
    cup.position.set(Math.cos(a) * 0.54, 0.84, Math.sin(a) * 0.54);
    teaGroup.add(saucer, cup);

    const cx = Math.cos(a) * 1.44;
    const cz = Math.sin(a) * 1.44;
    const chairYaw = Math.atan2(-cx, -cz);
    const chairGroup = new THREE.Group();
    chairGroup.position.set(cx, 0, cz);
    chairGroup.rotation.y = chairYaw;

    // 4 tapered walnut legs + cross-bars (spacious 0.68m x 0.62m garden armchair!)
    for (const lx of [-0.28, 0.28]) {
      for (const lz of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.024, 0.38, 8),
          walnutMat,
        );
        leg.position.set(lx, 0.19, lz);
        chairGroup.add(leg);
      }
      const sideRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.045, 0.48),
        bronzeIronMat,
      );
      sideRail.position.set(lx, 0.16, 0);
      chairGroup.add(sideRail);
    }

    // Wide wooden seat frame + generous plush cream linen cushion (top = 0.48)
    const seatBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.065, 0.58),
      oakLightMat,
    );
    seatBase.position.set(0, 0.39, 0);
    const seatCushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.09, 0.5),
      linenCushionMat,
    );
    seatCushion.position.set(0, 0.455, 0.01);
    const seatPiping = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.03, 0.52),
      linenTrimMat,
    );
    seatPiping.position.set(0, 0.44, 0.01);
    chairGroup.add(seatBase, seatCushion, seatPiping);

    // Tall curved slatted backrest + upholstered cream back pillow (zero character poke-through!)
    for (const bx of [-0.29, 0.29]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.032, 0.64, 8),
        walnutMat,
      );
      post.position.set(bx, 0.72, -0.27);
      const armPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.028, 0.24, 8),
        bronzeIronMat,
      );
      armPost.position.set(bx, 0.52, 0.16);
      const armRest = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.045, 0.52),
        oakLightMat,
      );
      armRest.position.set(bx, 0.64, -0.04);
      chairGroup.add(post, armPost, armRest);
    }
    const backTopRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.085, 0.065),
      walnutMat,
    );
    backTopRail.position.set(0, 1.02, -0.27);
    const backMidRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.055, 0.05),
      oakLightMat,
    );
    backMidRail.position.set(0, 0.76, -0.27);
    for (const sx of [-0.17, 0, 0.17]) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.56, 0.035),
        oakLightMat,
      );
      slat.position.set(sx, 0.72, -0.27);
      chairGroup.add(slat);
    }
    const backPillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.34, 0.09),
      linenCushionMat,
    );
    backPillow.position.set(0, 0.68, -0.21);
    chairGroup.add(backTopRail, backMidRail, backPillow);
    teaGroup.add(chairGroup);

    const seatId = 910 + i;
    teaSeatIds.push(seatId);
    teaSeats.push({
      id: seatId,
      label: 'Ngồi bàn trà',
      color: '#6E9B84',
      x: TEA_X + cx + Math.sin(chairYaw) * 0.03,
      y: plateauY + 0.29,
      z: TEA_Z + cz + Math.cos(chairYaw) * 0.03,
      yaw: chairYaw,
    });
    circleColliders.push({ x: TEA_X + cx, z: TEA_Z + cz, radius: 0.34 });
  }
  circleColliders.push({ x: TEA_X, z: TEA_Z, radius: 0.85 });

  // ---------------------------------------------------------------------------
  // 7. KHU NGỰA LÒ XO CUTE CÔNG VIÊN (3 Cute Pastel Spring Horses!)
  //    Replaces old swing at (-23.2, -16.4) — open soft play pad with 3 rocking ponies
  // ---------------------------------------------------------------------------
  const HORSES_CENTER_X = -23.2;
  const HORSES_CENTER_Z = -16.4;
  const playPadRim = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.1, 2.3),
    stoneCurbMat,
  );
  playPadRim.position.set(HORSES_CENTER_X, plateauY - 0.01, HORSES_CENTER_Z);
  const playPadMat = createToonMaterial('#FEF3C7');
  const playPadTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.3, 0.08, 2.0),
    playPadMat,
  );
  playPadTop.position.set(HORSES_CENTER_X, plateauY + 0.025, HORSES_CENTER_Z);
  parkGroup.add(playPadRim, playPadTop);

  const horseSpecs: {
    id: number;
    label: string;
    x: number;
    z: number;
    bodyColor: string;
    maneColor: string;
    saddleColor: string;
    yaw: number;
    phase: number;
  }[] = [
    {
      id: SPRING_HORSE_SEAT_IDS[0],
      label: 'Ngựa Mây',
      x: HORSES_CENTER_X - 1.32,
      z: HORSES_CENTER_Z,
      bodyColor: '#FFFFFF',
      maneColor: '#38BDF8',
      saddleColor: '#2563EB',
      yaw: Math.PI,
      phase: 0,
    },
    {
      id: SPRING_HORSE_SEAT_IDS[1],
      label: 'Ngựa Nắng',
      x: HORSES_CENTER_X,
      z: HORSES_CENTER_Z,
      bodyColor: '#FDE68A',
      maneColor: '#F59E0B',
      saddleColor: '#EA580C',
      yaw: Math.PI,
      phase: 1.1,
    },
    {
      id: SPRING_HORSE_SEAT_IDS[2],
      label: 'Ngựa Đào',
      x: HORSES_CENTER_X + 1.32,
      z: HORSES_CENTER_Z,
      bodyColor: '#FECDD3',
      maneColor: '#FB7185',
      saddleColor: '#E11D48',
      yaw: Math.PI,
      phase: 2.2,
    },
  ];

  const springMat = createToonMaterial('#64748B');
  const horseEyeMat = createToonMaterial('#1E293B');
  const blushMat = createToonMaterial('#FCA5A5');
  const springHorseSeats: WestParkSpringHorseHandle[] = [];
  const horseAnimNodes: {
    pivot: THREE.Group;
    anchor: THREE.Object3D;
    phase: number;
    occupied: boolean;
    amp: number;
    currentPitch: number;
    yaw: number;
  }[] = [];

  for (const hs of horseSpecs) {
    const hg = new THREE.Group();
    hg.position.set(hs.x, plateauY + 0.05, hs.z);
    hg.rotation.y = hs.yaw;
    parkGroup.add(hg);

    const basePlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.07, 12),
      ironMat,
    );
    basePlate.position.y = 0.035;
    hg.add(basePlate);

    // Coiled steel spring rings
    for (let r = 0; r < 5; r++) {
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.028, 7, 14),
        springMat,
      );
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.1 + r * 0.075;
      hg.add(coil);
    }

    const pivot = new THREE.Group();
    pivot.position.y = 0.44;
    hg.add(pivot);

    const bodyMat = createToonMaterial(hs.bodyColor);
    const maneMat = createToonMaterial(hs.maneColor);
    const saddleMat = createToonMaterial(hs.saddleColor);

    // Cute rounded pony torso (slimmed for natural straddle + flush saddle seating!)
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.165, 0.44, 6, 12),
      bodyMat,
    );
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.2, 0);
    pivot.add(torso);

    // Cozy pastel saddle + footrest bar
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.08, 0.34),
      saddleMat,
    );
    saddle.position.set(0, 0.35, -0.02);
    const footrest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.52, 6),
      whiteSteelMat,
    );
    footrest.rotation.z = Math.PI / 2;
    footrest.position.set(0, 0.02, 0.04);
    pivot.add(saddle, footrest);

    // Stubby cute rocking legs tucked neatly
    for (const lx of [-0.12, 0.12]) {
      for (const lz of [-0.18, 0.2]) {
        const leg = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.052, 0.12, 4, 8),
          bodyMat,
        );
        leg.position.set(lx, 0.06, lz);
        leg.rotation.x = lz > 0 ? -0.32 : 0.32;
        pivot.add(leg);
      }
    }

    // Neck + cute rounded head + snout + floppy ears + mane + handle bars!
    const neck = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.115, 0.24, 5, 10),
      bodyMat,
    );
    neck.position.set(0, 0.44, 0.26);
    neck.rotation.x = 0.35;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bodyMat);
    head.scale.set(0.95, 0.92, 1.18);
    head.position.set(0, 0.65, 0.38);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), blushMat);
    snout.scale.set(1.0, 0.82, 0.9);
    snout.position.set(0, 0.6, 0.54);
    pivot.add(neck, head, snout);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), bodyMat);
      ear.position.set(side * 0.1, 0.82, 0.32);
      ear.rotation.z = -side * 0.28;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 6), horseEyeMat);
      eye.position.set(side * 0.14, 0.68, 0.44);
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.16, 6),
        whiteSteelMat,
      );
      handle.rotation.z = Math.PI / 2;
      handle.position.set(side * 0.15, 0.61, 0.25);
      pivot.add(ear, eye, handle);
    }

    // Fluffy crest mane + tail
    for (let m = 0; m < 3; m++) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), maneMat);
      tuft.position.set(0, 0.77 - m * 0.12, 0.26 - m * 0.05);
      pivot.add(tuft);
    }
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), maneMat);
    tail.scale.set(0.75, 1.25, 0.75);
    tail.position.set(0, 0.26, -0.34);
    tail.rotation.x = -0.45;
    pivot.add(tail);

    // Anchor at y = 0.185 so sit pelvisY (0.20) lands at 0.385 — tightly flush on 0.39 saddle!
    const anchorObj = new THREE.Object3D();
    anchorObj.position.set(0, 0.185, -0.02);
    pivot.add(anchorObj);

    const stateNode = {
      pivot,
      anchor: anchorObj,
      phase: hs.phase,
      occupied: false,
      amp: 0.055,
      currentPitch: 0,
      yaw: hs.yaw,
    };
    horseAnimNodes.push(stateNode);

    circleColliders.push({ x: hs.x, z: hs.z, radius: 0.34 });

    springHorseSeats.push({
      id: hs.id,
      label: hs.label,
      color: hs.saddleColor,
      x: hs.x,
      y: plateauY + 0.68,
      z: hs.z,
      yaw: hs.yaw,
      setOccupied: (occ: boolean) => {
        stateNode.occupied = occ;
      },
      getWorldPose: (outPos: THREE.Vector3) => {
        pivot.updateMatrixWorld(true);
        anchorObj.getWorldPosition(outPos);
        return stateNode.currentPitch;
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 8. CÂY CAO LÁ VÀNG, ĐÁ RÊU, CHẬU HOA CHI TIẾT & BỤI HOA CÚC TRẮNG (ĐI XUYÊN ĐƯỢC)
  // ---------------------------------------------------------------------------
  const goldenTrunkMat = createToonMaterial('#9C6F49');
  const goldLeafDeepMat = createToonMaterial('#D97706');
  const goldLeafMidMat = createToonMaterial('#F59E0B');
  const goldLeafBrightMat = createToonMaterial('#FBBF24');
  const goldLeafSunnyMat = createToonMaterial('#FDE047');

  for (const [tx, tz, sc] of WEST_PARK_GOLDEN_TREES) {
    const tg = new THREE.Group();
    tg.position.set(tx, plateauY, tz);
    tg.scale.setScalar(sc);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.28, 3.4, 8),
      goldenTrunkMat,
    );
    trunk.position.y = 1.7;
    const branchL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, 1.25, 6),
      goldenTrunkMat,
    );
    branchL.position.set(-0.42, 3.15, 0.14);
    branchL.rotation.z = 0.62;
    const branchR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, 1.15, 6),
      goldenTrunkMat,
    );
    branchR.position.set(0.42, 3.25, -0.14);
    branchR.rotation.z = -0.58;
    tg.add(trunk, branchL, branchR);

    const canopySpecs: [number, number, number, number, number, THREE.Material][] = [
      [0, 4.25, 0, 1.38, 1.02, goldLeafMidMat],
      [-0.85, 3.65, 0.35, 0.96, 0.78, goldLeafDeepMat],
      [0.85, 3.75, -0.32, 0.96, 0.78, goldLeafBrightMat],
      [0.12, 5.05, 0.08, 0.98, 0.84, goldLeafBrightMat],
      [-0.25, 5.55, -0.1, 0.68, 0.58, goldLeafSunnyMat],
    ];
    for (const [cx, cy, cz, r, sy, mat] of canopySpecs) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), mat);
      puff.position.set(cx, cy, cz);
      puff.scale.set(1.06, sy, 1.04);
      tg.add(puff);
    }

    parkGroup.add(tg);
    circleColliders.push({ x: tx, z: tz, radius: 0.42 * sc });
  }

  // Scenic Layered Mossy Boulders (compact colliders, great bug-perch spots!)
  const rockStoneMat = createToonMaterial('#8B9095');
  const rockDarkMat = createToonMaterial('#6E747B');
  const mossCapMat = createToonMaterial('#5EAA4C');
  for (const rk of WEST_PARK_ROCK_SPOTS) {
    const rg = new THREE.Group();
    rg.position.set(rk.x, plateauY - 0.04, rk.z);
    rg.rotation.y = rk.rotY;
    rg.scale.setScalar(rk.scale);

    const mainStone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.72, 1),
      rockStoneMat,
    );
    mainStone.scale.set(1.18, 0.78, 0.98);
    mainStone.position.y = 0.4;
    const mossCap = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.56, 1),
      mossCapMat,
    );
    mossCap.scale.set(1.12, 0.34, 0.92);
    mossCap.position.set(0.05, 0.68, 0.03);
    const sideStone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.42, 0),
      rockDarkMat,
    );
    sideStone.scale.set(1.1, 0.75, 0.95);
    sideStone.position.set(-0.56, 0.24, 0.28);
    const frontPebble = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      rockStoneMat,
    );
    frontPebble.scale.set(1.15, 0.7, 0.95);
    frontPebble.position.set(0.54, 0.14, 0.34);

    rg.add(mainStone, mossCap, sideStone, frontPebble);
    parkGroup.add(rg);
    circleColliders.push({
      x: rk.x,
      z: rk.z,
      radius: 0.72 * rk.scale,
      jumpTopY: plateauY + rk.topOffset,
    });
  }

  // Lush Walk-Through Chest-High White Daisy Bushes ("Bụi Hoa Cúc Trắng" — ZERO COLLIDERS so players walk smoothly through!)
  const bushShadowGreenMat = createToonMaterial('#2D723B');
  const bushDeepGreenMat = createToonMaterial('#3B8E4C');
  const bushFreshGreenMat = createToonMaterial('#5DBB63');
  const daisyPetalMat = createToonMaterial('#FFFFFF');
  const daisyInnerRingMat = createToonMaterial('#FEF3C7');
  const daisyCoreMat = createToonMaterial('#F59E0B');

  const daisyPetalGeo = new THREE.SphereGeometry(0.052, 7, 5);
  const daisyInnerGeo = new THREE.CylinderGeometry(0.044, 0.038, 0.018, 8);
  const daisyDomeGeo = new THREE.SphereGeometry(0.038, 7, 6);

  for (const db of WEST_PARK_DAISY_BUSHES) {
    const bg = new THREE.Group();
    bg.position.set(db.x, plateauY - 0.03, db.z);
    bg.rotation.y = db.rotY;
    bg.scale.setScalar(db.scale);

    // Rich chest-high layered foliage mound (~0.80m tall x 1.15m wide)
    for (const [lx, ly, lz, lr, sy, lmat] of [
      [0, 0.3, 0, 0.46, 0.88, bushShadowGreenMat],
      [-0.31, 0.24, 0.2, 0.34, 0.82, bushDeepGreenMat],
      [0.32, 0.25, 0.18, 0.33, 0.82, bushFreshGreenMat],
      [-0.24, 0.26, -0.26, 0.32, 0.84, bushDeepGreenMat],
      [0.25, 0.26, -0.24, 0.33, 0.84, bushShadowGreenMat],
      [0.02, 0.52, 0.04, 0.36, 0.82, bushFreshGreenMat],
      [-0.14, 0.44, 0.22, 0.26, 0.85, bushFreshGreenMat],
    ] as [number, number, number, number, number, THREE.Material][]) {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(lr, 10, 8), lmat);
      lobe.scale.set(1.08, sy, 1.05);
      lobe.position.set(lx, ly, lz);
      bg.add(lobe);
    }

    // 11 Large Multi-Petal White Daisy Blossoms (~0.20m diameter!) framing crown & upper sides
    for (const [fx, fy, fz, sc, tiltX, tiltZ] of [
      [0.02, 0.82, 0.04, 1.16, 0.06, 0.04],
      [-0.26, 0.72, 0.24, 1.06, 0.35, 0.28],
      [0.26, 0.74, 0.2, 1.04, 0.32, -0.28],
      [-0.2, 0.74, -0.22, 1.0, -0.32, 0.25],
      [0.22, 0.72, -0.22, 1.02, -0.34, -0.26],
      [-0.44, 0.48, 0.24, 0.96, 0.58, 0.48],
      [0.44, 0.48, 0.18, 0.95, 0.52, -0.52],
      [0.0, 0.56, 0.4, 1.02, 0.65, 0.0],
      [-0.36, 0.5, -0.28, 0.92, -0.55, 0.45],
      [0.36, 0.52, -0.26, 0.94, -0.52, -0.45],
      [0.04, 0.52, -0.42, 0.95, -0.64, -0.05],
    ] as [number, number, number, number, number, number][]) {
      const fl = new THREE.Group();
      fl.position.set(fx, fy, fz);
      fl.rotation.set(tiltX, 0, tiltZ);
      fl.scale.setScalar(sc);
      for (let p = 0; p < 8; p++) {
        const pa = (p / 8) * Math.PI * 2;
        const petal = new THREE.Mesh(daisyPetalGeo, daisyPetalMat);
        petal.scale.set(0.72, 0.38, 1.42);
        petal.position.set(Math.sin(pa) * 0.068, 0, Math.cos(pa) * 0.068);
        petal.rotation.y = pa;
        fl.add(petal);
      }
      const ring = new THREE.Mesh(daisyInnerGeo, daisyInnerRingMat);
      ring.position.y = 0.01;
      const center = new THREE.Mesh(daisyDomeGeo, daisyCoreMat);
      center.scale.set(1.0, 0.72, 1.0);
      center.position.y = 0.022;
      fl.add(ring, center);
      bg.add(fl);
    }

    parkGroup.add(bg);
  }

  // Detailed Architectural Stone Flower Planters framing Gallery & Fossil Center steps
  const planterCoralMat = createToonMaterial('#FB7185');
  const planterPlanterSpots: [number, number][] = [
    [GALLERY_X - 4.3, GALLERY_Z + 3.2],
    [GALLERY_X + 4.3, GALLERY_Z + 3.2],
    [FOSSIL_X - 2.65, FOSSIL_Z + 2.35],
    [FOSSIL_X + 2.65, FOSSIL_Z + 2.35],
  ];
  for (const [px, pz] of planterPlanterSpots) {
    const pg = new THREE.Group();
    pg.position.set(px, plateauY, pz);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.18, 0.68),
      stoneCurbMat,
    );
    plinth.position.y = 0.03; // spans [-0.06, +0.12]
    const potBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.25, 0.34, 8),
      warmSandstoneMat,
    );
    potBody.position.y = 0.28;
    const potLip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.34, 0.08, 8),
      sandstoneTrimMat,
    );
    potLip.position.y = 0.46;
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.04, 8),
      soilMat,
    );
    soil.position.y = 0.49;
    pg.add(plinth, potBody, potLip, soil);

    for (const [lx, ly, lz, lr, mat] of [
      [0, 0.62, 0, 0.24, bushDeepGreenMat],
      [-0.14, 0.56, 0.1, 0.16, bushFreshGreenMat],
      [0.14, 0.56, -0.08, 0.16, bushFreshGreenMat],
      [0.06, 0.58, 0.14, 0.15, leafDarkMat],
    ] as [number, number, number, number, THREE.Material][]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(lr, 7, 6), mat);
      m.scale.set(1.05, 0.8, 1.05);
      m.position.set(lx, ly, lz);
      pg.add(m);
    }

    for (const [fx, fy, fz, pmat] of [
      [0, 0.81, 0, daisyPetalMat],
      [-0.14, 0.72, 0.12, planterCoralMat],
      [0.14, 0.72, 0.1, daisyPetalMat],
      [0.08, 0.74, -0.13, planterCoralMat],
    ] as [number, number, number, THREE.Material][]) {
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), pmat);
        pet.scale.set(0.85, 0.45, 1.2);
        pet.position.set(fx + Math.sin(pa) * 0.036, fy, fz + Math.cos(pa) * 0.036);
        pet.rotation.y = pa;
        pg.add(pet);
      }
      const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.024, 5, 4), daisyCoreMat);
      ctr.position.set(fx, fy + 0.01, fz);
      pg.add(ctr);
    }

    parkGroup.add(pg);
    circleColliders.push({ x: px, z: pz, radius: 0.36 });
  }

  // ---------------------------------------------------------------------------
  // ANIMATION LOOP (Zero allocations!)
  // ---------------------------------------------------------------------------
  return {
    teaSeats,
    teaTable: { id: 90, x: TEA_X, z: TEA_Z, seatIds: teaSeatIds },
    springHorseSeats,
    springHorsesCenter: { x: HORSES_CENTER_X, z: HORSES_CENTER_Z },
    ferrisSeat,
    fossilCenterAnchor,
    fossilCenterRayTargets,
    cloudGalleryAnchor,
    cloudGalleryRayTargets,
    ferrisWheelAnchor,
    ferrisWheelRayTargets,
    elevator: elevatorInfo,
    update: (elapsed: number, delta: number, activeNearPark: boolean) => {
      if (!activeNearPark) return;

      // Rotate Cloud Ferris wheel & keep every hot-air-balloon gondola upright
      currentWheelAngle = elapsed * 0.22;
      ferrisWheelPivot.rotation.z = currentWheelAngle;
      for (let i = 0; i < gondolas.length; i++) {
        gondolas[i].rotation.z =
          -currentWheelAngle + Math.sin(elapsed * 1.3 + i) * 0.025;
      }

      // Gentle float on Cloud Gallery decorative cloudlets
      cloudletL.position.y = 1.05 + Math.sin(elapsed * 1.3) * 0.14;
      cloudletR.position.y = 1.15 + Math.sin(elapsed * 1.3 + 1.8) * 0.14;

      // Cheerful Spring Horse rocking motion
      for (let i = 0; i < horseAnimNodes.length; i++) {
        const hn = horseAnimNodes[i];
        const targetAmp = hn.occupied ? 0.26 : 0.045;
        hn.amp += (targetAmp - hn.amp) * Math.min(1, delta * 4.5);
        hn.currentPitch = Math.sin(elapsed * 3.4 + hn.phase) * hn.amp;
        hn.pivot.rotation.x = hn.currentPitch;
        hn.pivot.position.y =
          0.44 + Math.abs(Math.sin(elapsed * 3.4 + hn.phase)) * (hn.occupied ? 0.055 : 0.015);
      }
    },
  };
}
