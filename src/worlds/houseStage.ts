import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  HouseCollider,
  HouseDoorHandle,
  HouseLampInfo,
  HouseRoomId,
  HouseWallSurface,
  PaintStyleSpec,
  PlacedFurniture,
} from '../types/furniture';
import { FURNITURE_BY_ID, getHouseRoomAt } from '../data/furnitureCatalog';
import { buildFurnitureMesh } from '../three/furniture3d';
import {
  DisplayFurnitureController,
  populateDisplayFurnitureItems,
  updateDisplayFurnitureAnimation,
} from '../three/displayFurniture3d';
import {
  clayMat,
  createCheckerFloorTexture,
  createPaintPatternTexture,
  createWoodPlankTexture,
  glossyClayMat,
} from '../three/houseMaterials';

export const HOUSE_WALK_BOUNDS = {
  minX: -12.85,
  maxX: 9.85,
  minZ: -8.95,
  maxZ: 6.95,
};

export const HOUSE_ENTRY_SPAWN = {
  x: -1.8,
  y: 0,
  z: 5.75,
  rotY: Math.PI,
};

export interface HouseStageOptions {
  placedFurniture: PlacedFurniture[];
  editFurnitureMode?: boolean;
  openDoors?: Record<string, boolean>;
  houseLightsOn?: boolean;
  lampStates?: Record<string, boolean>;
}

export interface HouseStageWorld {
  group: THREE.Group;
  groundMesh: THREE.Mesh;
  clickTargets: THREE.Object3D[];
  colliders: HouseCollider[];
  doors: HouseDoorHandle[];
  wallSurfaces: HouseWallSurface[];
  furnitureMeshes: Map<string, THREE.Object3D>;
  setHouseLightsOn: (on: boolean) => void;
  getHouseLightsOn: () => boolean;
  setLampOn: (instanceId: string, on: boolean) => void;
  getHouseLamps: () => HouseLampInfo[];
  setActiveBathtub: (instanceId: string | null) => void;
  setActiveBed: (instanceId: string | null) => void;
  resolveCollision: (x: number, z: number, radius?: number) => { x: number; z: number };
  update: (
    elapsed: number,
    context?: { cameraPos?: THREE.Vector3; playerPos?: { x: number; z: number } },
  ) => void;
  dispose: () => void;
}

const _invisibleProxyMat = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

function addBoxProxy(
  parent: THREE.Object3D,
  size: [number, number, number],
  pos: [number, number, number],
  userData: Record<string, unknown>,
  targets: THREE.Object3D[],
) {
  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(size[0], size[1], size[2]),
    _invisibleProxyMat,
  );
  proxy.position.set(pos[0], pos[1], pos[2]);
  proxy.userData = userData;
  parent.add(proxy);
  targets.push(proxy);
  return proxy;
}

export function buildHouseStage(options: HouseStageOptions): HouseStageWorld {
  const group = new THREE.Group();
  const clickTargets: THREE.Object3D[] = [];
  const colliders: HouseCollider[] = [];
  const disposables: THREE.Texture[] = [];
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const furnitureMeshes = new Map<string, THREE.Object3D>();

  const WALL_H = 3.25;
  const BASE_H = 0.34;
  const UPPER_H = WALL_H - BASE_H;
  const DOOR_H = 2.45;
  const HEADER_H = WALL_H - DOOR_H;
  const placedList = options.placedFurniture || [];

  const roomFloorPaint: Partial<Record<HouseRoomId, PaintStyleSpec>> = {};
  const roomWallPaint: Partial<Record<HouseRoomId, PaintStyleSpec>> = {};
  for (const pf of placedList) {
    const cat = FURNITURE_BY_ID[pf.catalogId];
    if (!cat?.paintSpec) continue;
    const room = getHouseRoomAt(pf.x, pf.z);
    if (cat.paintSpec.target === 'floor') {
      roomFloorPaint[room] = cat.paintSpec;
    } else {
      roomWallPaint[room] = cat.paintSpec;
    }
  }

  const woodTex = createWoodPlankTexture('#CC965E', '#9E6C3B', 9, 7);
  const groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(24.0, 17.0),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.76 }),
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(-1.5, 0, -1.0);
  groundMesh.userData = { kind: 'ground' };
  ownedGeometries.push(groundMesh.geometry);
  ownedMaterials.push(groundMesh.material as THREE.Material);

  const floorBase = new THREE.Mesh(
    new RoundedBoxGeometry(24.4, 0.44, 17.4, 2, 0.08),
    clayMat('#B48254', 0.74),
  );
  floorBase.position.set(-1.5, -0.23, -1.0);
  ownedGeometries.push(floorBase.geometry);
  group.add(floorBase, groundMesh);

  const makeRoomFloorMat = (
    room: HouseRoomId,
    w: number,
    d: number,
  ): THREE.MeshStandardMaterial => {
    const spec = roomFloorPaint[room];
    if (spec) {
      const tex = createPaintPatternTexture(
        spec.pattern,
        spec.primary,
        spec.secondary,
        Math.max(2, Math.round(w / 1.9)),
        Math.max(2, Math.round(d / 1.9)),
      );
      disposables.push(tex);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: spec.roughness ?? 0.65 });
      ownedMaterials.push(mat);
      return mat;
    }
    if (room === 'kitchen') {
      const kitchenTex = createCheckerFloorTexture('#F7F1E5', '#EAE0CC').clone();
      kitchenTex.repeat.set(4, 5);
      kitchenTex.needsUpdate = true;
      disposables.push(kitchenTex);
      const mat = new THREE.MeshStandardMaterial({ map: kitchenTex, roughness: 0.58 });
      ownedMaterials.push(mat);
      return mat;
    }
    if (room === 'bath') {
      const bathTex = createCheckerFloorTexture('#E4F4FB', '#CEE9F7').clone();
      bathTex.repeat.set(4, 5);
      bathTex.needsUpdate = true;
      disposables.push(bathTex);
      const mat = new THREE.MeshStandardMaterial({ map: bathTex, roughness: 0.52 });
      ownedMaterials.push(mat);
      return mat;
    }
    const defTex = createWoodPlankTexture().clone();
    defTex.repeat.set(Math.max(2, Math.round(w / 2.2)), Math.max(2, Math.round(d / 2.2)));
    defTex.needsUpdate = true;
    disposables.push(defTex);
    const mat = new THREE.MeshStandardMaterial({ map: defTex, roughness: 0.76 });
    ownedMaterials.push(mat);
    return mat;
  };

  const roomFloors: { id: HouseRoomId; x: number; z: number; w: number; d: number }[] = [
    { id: 'living', x: -4.75, z: 3.5, w: 17.48, d: 7.98 },
    { id: 'bedroom', x: -9.125, z: -5.0, w: 8.73, d: 8.98 },
    { id: 'backroom', x: -0.375, z: -5.0, w: 8.73, d: 8.98 },
    { id: 'kitchen', x: 7.25, z: 3.5, w: 6.45, d: 7.95 },
    { id: 'bath', x: 7.25, z: -5.0, w: 6.45, d: 8.95 },
  ];

  for (const rf of roomFloors) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(rf.w, rf.d),
      makeRoomFloorMat(rf.id, rf.w, rf.d),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(rf.x, 0.008, rf.z);
    mesh.receiveShadow = true;
    ownedGeometries.push(mesh.geometry);
    group.add(mesh);
  }

  const outerWallMat = clayMat('#F5E8D2', 0.78);
  const innerWallMat = clayMat('#EFE0C7', 0.78);
  const baseboardMat = clayMat('#DFCEB4', 0.76);
  const trimWoodMat = clayMat('#9D6D44', 0.7);
  const doorWoodMat = clayMat('#B87B49', 0.65);
  const handleGoldMat = glossyClayMat('#F4C95D', 0.25);

  const getPaintedWallMat = (
    room: HouseRoomId | undefined,
    fallback: THREE.Material,
    spanLen: number,
  ): THREE.Material => {
    if (!room) return fallback;
    const spec = roomWallPaint[room];
    if (!spec) return fallback;
    const tex = createPaintPatternTexture(
      spec.pattern,
      spec.primary,
      spec.secondary,
      Math.max(1, Math.round(spanLen / 2.2)),
      1,
    );
    disposables.push(tex);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: spec.roughness ?? 0.78 });
    ownedMaterials.push(mat);
    return mat;
  };

  interface FaceRooms {
    posX?: HouseRoomId;
    negX?: HouseRoomId;
    posZ?: HouseRoomId;
    negZ?: HouseRoomId;
  }

  const buildWallMaterials = (
    fallback: THREE.Material,
    w: number,
    d: number,
    faceRooms?: FaceRooms,
  ): THREE.Material | THREE.Material[] => {
    if (!faceRooms) return fallback;
    const hasAnyPaint =
      (faceRooms.posX && roomWallPaint[faceRooms.posX]) ||
      (faceRooms.negX && roomWallPaint[faceRooms.negX]) ||
      (faceRooms.posZ && roomWallPaint[faceRooms.posZ]) ||
      (faceRooms.negZ && roomWallPaint[faceRooms.negZ]);
    if (!hasAnyPaint) return fallback;
    return [
      getPaintedWallMat(faceRooms.posX, fallback, d),
      getPaintedWallMat(faceRooms.negX, fallback, d),
      fallback,
      fallback,
      getPaintedWallMat(faceRooms.posZ, fallback, w),
      getPaintedWallMat(faceRooms.negZ, fallback, w),
    ];
  };

  interface SmartWallGroup {
    id: string;
    upperGroup: THREE.Group;
    axis: 'x' | 'z';
    pos: number;
    minSpan: number;
    maxSpan: number;
    outerSide?: 1 | -1;
    currentScaleY: number;
    attachedItems: THREE.Object3D[];
  }

  const smartWalls: SmartWallGroup[] = [];
  const wallSnapList: HouseWallSurface[] = [];

  const createSmartWallGroup = (cfg: {
    id: string;
    axis: 'x' | 'z';
    pos: number;
    minSpan: number;
    maxSpan: number;
    outerSide?: 1 | -1;
    initHidden?: boolean;
  }): SmartWallGroup => {
    const upperGroup = new THREE.Group();
    upperGroup.position.set(0, BASE_H, 0);
    const initScale = cfg.initHidden ? 0.001 : 1;
    upperGroup.scale.y = initScale;
    upperGroup.visible = !cfg.initHidden;
    group.add(upperGroup);
    const sw: SmartWallGroup = {
      id: cfg.id,
      upperGroup,
      axis: cfg.axis,
      pos: cfg.pos,
      minSpan: cfg.minSpan,
      maxSpan: cfg.maxSpan,
      outerSide: cfg.outerSide,
      currentScaleY: initScale,
      attachedItems: [],
    };
    smartWalls.push(sw);
    return sw;
  };

  const addWallSegment = (
    sw: SmartWallGroup,
    x: number,
    z: number,
    w: number,
    d: number,
    mat: THREE.Material,
    colliderId?: string,
    addSnap = false,
    faceRooms?: FaceRooms,
  ) => {
    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(w, BASE_H, d), baseboardMat);
    baseMesh.position.set(x, BASE_H / 2, z);
    baseMesh.userData = { kind: 'house_wall', wallId: sw.id };
    baseMesh.receiveShadow = true;
    ownedGeometries.push(baseMesh.geometry);
    group.add(baseMesh);
    clickTargets.push(baseMesh);

    const upperMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, UPPER_H, d),
      buildWallMaterials(mat, w, d, faceRooms),
    );
    upperMesh.position.set(x, UPPER_H / 2, z);
    upperMesh.userData = { kind: 'house_wall', wallId: sw.id };
    upperMesh.castShadow = true;
    upperMesh.receiveShadow = true;
    ownedGeometries.push(upperMesh.geometry);
    sw.upperGroup.add(upperMesh);
    clickTargets.push(upperMesh);

    colliders.push({ type: 'box', id: colliderId, x, z, hw: w / 2, hd: d / 2 });

    if (addSnap) {
      const thickness = sw.axis === 'z' ? d : w;
      const halfSpan = (sw.axis === 'z' ? w : d) / 2;
      const centerSpan = sw.axis === 'z' ? x : z;
      wallSnapList.push({
        id: `${sw.id}_snap_${wallSnapList.length}`,
        wallGroupId: sw.id,
        axis: sw.axis,
        pos: sw.pos,
        minSpan: centerSpan - halfSpan + 0.18,
        maxSpan: centerSpan + halfSpan - 0.18,
        thickness,
        outerSide: sw.outerSide,
        isUp: () => sw.upperGroup.visible && sw.currentScaleY > 0.55,
      });
    }
  };

  const addHeaderAboveOpening = (
    sw: SmartWallGroup,
    x: number,
    z: number,
    w: number,
    d: number,
    mat: THREE.Material,
    faceRooms?: FaceRooms,
  ) => {
    const upperWall = new THREE.Mesh(
      new THREE.BoxGeometry(w, HEADER_H, d),
      buildWallMaterials(mat, w, d, faceRooms),
    );
    upperWall.position.set(x, DOOR_H - BASE_H + HEADER_H / 2, z);
    ownedGeometries.push(upperWall.geometry);
    sw.upperGroup.add(upperWall);

    const lintelW = sw.axis === 'z' ? w + 0.16 : d + 0.1;
    const lintelD = sw.axis === 'z' ? d + 0.08 : w + 0.16;
    const lintel = new THREE.Mesh(
      new RoundedBoxGeometry(
        sw.axis === 'z' ? lintelW : lintelD,
        0.16,
        sw.axis === 'z' ? lintelD : lintelW,
        2,
        0.03,
      ),
      trimWoodMat,
    );
    lintel.position.set(x, DOOR_H - BASE_H + 0.04, z);
    ownedGeometries.push(lintel.geometry);
    sw.upperGroup.add(lintel);
  };

  // ---------- 1. OUTER PERIMETER WALLS ----------
  const wallBack = createSmartWallGroup({
    id: 'wall_back',
    axis: 'z',
    pos: -9.5,
    minSpan: -13.5,
    maxSpan: 10.5,
    outerSide: -1,
  });
  addWallSegment(wallBack, -9.195, -9.5, 8.89, 0.28, outerWallMat, 'wall_back_bed', true, {
    posZ: 'bedroom',
  });
  addWallSegment(wallBack, -0.375, -9.5, 8.75, 0.28, outerWallMat, 'wall_back_mid', true, {
    posZ: 'backroom',
  });
  addWallSegment(wallBack, 7.32, -9.5, 6.64, 0.28, outerWallMat, 'wall_back_bath', true, {
    posZ: 'bath',
  });

  const wallLeft = createSmartWallGroup({
    id: 'wall_left',
    axis: 'x',
    pos: -13.5,
    minSpan: -9.5,
    maxSpan: 7.5,
    outerSide: -1,
  });
  addWallSegment(wallLeft, -13.5, -4.93, 0.28, 8.86, outerWallMat, 'wall_left_bed', true, {
    posX: 'bedroom',
  });
  addWallSegment(wallLeft, -13.5, 3.43, 0.28, 7.86, outerWallMat, 'wall_left_liv', true, {
    posX: 'living',
  });

  const wallRight = createSmartWallGroup({
    id: 'wall_right',
    axis: 'x',
    pos: 10.5,
    minSpan: -9.5,
    maxSpan: 7.5,
    outerSide: 1,
  });
  addWallSegment(wallRight, 10.5, -4.93, 0.28, 8.86, outerWallMat, 'wall_right_bath', true, {
    negX: 'bath',
  });
  addWallSegment(wallRight, 10.5, 3.43, 0.28, 7.86, outerWallMat, 'wall_right_kit', true, {
    negX: 'kitchen',
  });

  const wallFront = createSmartWallGroup({
    id: 'wall_front',
    axis: 'z',
    pos: 7.5,
    minSpan: -13.5,
    maxSpan: 10.5,
    outerSide: 1,
    initHidden: true,
  });
  addWallSegment(wallFront, -8.27, 7.5, 10.74, 0.28, outerWallMat, 'wall_front_l', true, {
    negZ: 'living',
  });
  addWallSegment(wallFront, 1.65, 7.5, 4.7, 0.28, outerWallMat, 'wall_front_r1', true, {
    negZ: 'living',
  });
  addWallSegment(wallFront, 7.32, 7.5, 6.64, 0.28, outerWallMat, 'wall_front_r2', true, {
    negZ: 'kitchen',
  });
  addHeaderAboveOpening(wallFront, -1.8, 7.5, 2.2, 0.28, outerWallMat, { negZ: 'living' });

  // ---------- 2. INTERIOR PARTITION WALLS ----------
  const partBedroomFront = createSmartWallGroup({
    id: 'part_bed_front',
    axis: 'z',
    pos: -0.5,
    minSpan: -13.5,
    maxSpan: -4.75,
  });
  addWallSegment(partBedroomFront, -11.35, -0.5, 4.02, 0.24, innerWallMat, 'part_bed_1', true, {
    posZ: 'living',
    negZ: 'bedroom',
  });
  addWallSegment(partBedroomFront, -6.105, -0.5, 2.71, 0.24, innerWallMat, 'part_bed_2', true, {
    posZ: 'living',
    negZ: 'bedroom',
  });
  addHeaderAboveOpening(partBedroomFront, -8.4, -0.5, 1.88, 0.24, innerWallMat, {
    posZ: 'living',
    negZ: 'bedroom',
  });

  const partBackFront = createSmartWallGroup({
    id: 'part_back_front',
    axis: 'z',
    pos: -0.5,
    minSpan: -4.75,
    maxSpan: 4.0,
  });
  addWallSegment(partBackFront, -3.045, -0.5, 3.41, 0.24, innerWallMat, 'part_back_1', true, {
    posZ: 'living',
    negZ: 'backroom',
  });
  addWallSegment(partBackFront, 2.27, -0.5, 3.46, 0.24, innerWallMat, 'part_back_2', true, {
    posZ: 'living',
    negZ: 'backroom',
  });
  addHeaderAboveOpening(partBackFront, -0.4, -0.5, 1.88, 0.24, innerWallMat, {
    posZ: 'living',
    negZ: 'backroom',
  });

  const partBackMid = createSmartWallGroup({
    id: 'part_back_mid',
    axis: 'x',
    pos: -4.75,
    minSpan: -9.5,
    maxSpan: -0.5,
  });
  addWallSegment(partBackMid, -4.75, -4.99, 0.24, 8.74, innerWallMat, 'part_back_mid', true, {
    posX: 'backroom',
    negX: 'bedroom',
  });

  const partKitchen = createSmartWallGroup({
    id: 'part_kitchen',
    axis: 'x',
    pos: 4.0,
    minSpan: -0.5,
    maxSpan: 7.5,
  });
  addWallSegment(partKitchen, 4.0, 0.66, 0.24, 2.08, innerWallMat, 'part_kit_1', true, {
    posX: 'kitchen',
    negX: 'living',
  });
  addWallSegment(partKitchen, 4.0, 6.03, 0.24, 2.66, innerWallMat, 'part_kit_2', true, {
    posX: 'kitchen',
    negX: 'living',
  });
  addHeaderAboveOpening(partKitchen, 4.0, 3.2, 0.24, 3.0, innerWallMat, {
    posX: 'kitchen',
    negX: 'living',
  });
  [1.7, 4.7].forEach((az) => {
    const pillar = new THREE.Mesh(
      new RoundedBoxGeometry(0.3, DOOR_H - BASE_H, 0.16, 2, 0.03),
      trimWoodMat,
    );
    pillar.position.set(4.0, (DOOR_H - BASE_H) / 2, az);
    ownedGeometries.push(pillar.geometry);
    partKitchen.upperGroup.add(pillar);
  });

  const partBathFront = createSmartWallGroup({
    id: 'part_bath_front',
    axis: 'z',
    pos: -0.5,
    minSpan: 4.0,
    maxSpan: 10.5,
  });
  addWallSegment(partBathFront, 4.335, -0.5, 0.43, 0.24, innerWallMat, 'part_bath_1', false, {
    posZ: 'kitchen',
    negZ: 'bath',
  });
  addWallSegment(partBathFront, 8.355, -0.5, 4.01, 0.24, innerWallMat, 'part_bath_2', true, {
    posZ: 'kitchen',
    negZ: 'bath',
  });
  addHeaderAboveOpening(partBathFront, 5.45, -0.5, 1.8, 0.24, innerWallMat, {
    posZ: 'kitchen',
    negZ: 'bath',
  });

  const partBackBath = createSmartWallGroup({
    id: 'part_back_bath',
    axis: 'x',
    pos: 4.0,
    minSpan: -9.5,
    maxSpan: -0.5,
  });
  addWallSegment(partBackBath, 4.0, -4.99, 0.24, 8.74, innerWallMat, 'part_back_bath', true, {
    posX: 'bath',
    negX: 'backroom',
  });

  // ---------- 3. INTERACTIVE HINGED INTERIOR DOORS ----------
  const doorControllers: {
    handle: HouseDoorHandle;
    pivot: THREE.Group;
    closedAngle: number;
    openAngle: number;
    currentAngle: number;
    collider: HouseCollider;
  }[] = [];

  const createHingedDoor = (cfg: {
    id: string;
    label: string;
    hingeX: number;
    hingeZ: number;
    centerX: number;
    centerZ: number;
    width: number;
    openAngle: number;
    colHW: number;
    colHD: number;
    wallGroup: SmartWallGroup;
  }) => {
    const isOpenInit = Boolean(options.openDoors?.[cfg.id]);
    const pivot = new THREE.Group();
    pivot.position.set(cfg.hingeX, 0, cfg.hingeZ);
    const leafH = DOOR_H - 0.04;
    const panel = new THREE.Mesh(
      new RoundedBoxGeometry(cfg.width, leafH, 0.09, 2, 0.03),
      doorWoodMat,
    );
    panel.position.set(cfg.width / 2, leafH / 2, 0);
    panel.userData = { kind: 'house_door', doorId: cfg.id };
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 7), handleGoldMat);
    knob.position.set(cfg.width - 0.18, 1.0, 0.07);
    knob.userData = { kind: 'house_door', doorId: cfg.id };
    ownedGeometries.push(panel.geometry, knob.geometry);
    pivot.add(panel, knob);
    pivot.rotation.y = isOpenInit ? cfg.openAngle : 0;
    group.add(pivot);
    cfg.wallGroup.attachedItems.push(pivot);
    clickTargets.push(panel);

    const doorCollider: HouseCollider = {
      type: 'box',
      id: `col_${cfg.id}`,
      x: isOpenInit ? 9999 : cfg.centerX,
      z: isOpenInit ? 9999 : cfg.centerZ,
      hw: isOpenInit ? 0 : cfg.colHW,
      hd: isOpenInit ? 0 : cfg.colHD,
    };
    colliders.push(doorCollider);

    addBoxProxy(
      group,
      [cfg.width + 0.2, DOOR_H, 0.72],
      [cfg.centerX, DOOR_H / 2, cfg.centerZ],
      { kind: 'house_door', doorId: cfg.id },
      clickTargets,
    );

    const handle: HouseDoorHandle = {
      id: cfg.id,
      label: cfg.label,
      x: cfg.centerX,
      z: cfg.centerZ,
      isOpen: isOpenInit,
      setOpen: (open: boolean) => {
        handle.isOpen = open;
        if (open) {
          doorCollider.x = 9999;
          doorCollider.z = 9999;
          doorCollider.hw = 0;
          doorCollider.hd = 0;
        } else {
          doorCollider.x = cfg.centerX;
          doorCollider.z = cfg.centerZ;
          doorCollider.hw = cfg.colHW;
          doorCollider.hd = cfg.colHD;
        }
      },
    };
    doorControllers.push({
      handle,
      pivot,
      closedAngle: 0,
      openAngle: cfg.openAngle,
      currentAngle: isOpenInit ? cfg.openAngle : 0,
      collider: doorCollider,
    });
  };

  createHingedDoor({
    id: 'door_bedroom',
    label: 'Cửa Phòng Ngủ',
    hingeX: -9.32,
    hingeZ: -0.5,
    centerX: -8.4,
    centerZ: -0.5,
    width: 1.84,
    openAngle: 1.48,
    colHW: 0.96,
    colHD: 0.22,
    wallGroup: partBedroomFront,
  });

  createHingedDoor({
    id: 'door_back',
    label: 'Cửa Phòng Sau',
    hingeX: -1.32,
    hingeZ: -0.5,
    centerX: -0.4,
    centerZ: -0.5,
    width: 1.84,
    openAngle: 1.48,
    colHW: 0.96,
    colHD: 0.22,
    wallGroup: partBackFront,
  });

  createHingedDoor({
    id: 'door_bath',
    label: 'Cửa Phòng Tắm',
    hingeX: 4.57,
    hingeZ: -0.5,
    centerX: 5.45,
    centerZ: -0.5,
    width: 1.76,
    openAngle: 1.48,
    colHW: 0.92,
    colHD: 0.22,
    wallGroup: partBathFront,
  });

  const doors = doorControllers.map((d) => d.handle);

  // ---------- 4. HOUSE LIGHTS / CLOCKS / BATHTUBS / BEDS / DISPLAY ----------
  let houseLightsOn = options.houseLightsOn ?? true;
  let activeBathtubId: string | null = null;

  const overheadWarmLight = new THREE.PointLight('#FFF1DA', houseLightsOn ? 14 : 1.5, 42, 0.75);
  overheadWarmLight.position.set(-1.5, 6.2, -0.5);
  group.add(overheadWarmLight);

  const overheadBathLight = new THREE.PointLight('#E6F6FF', houseLightsOn ? 7 : 0.8, 22, 0.9);
  overheadBathLight.position.set(7.2, 5.2, -4.5);
  group.add(overheadBathLight);

  const MAX_HOUSE_LIGHTS = 6;
  const houseLightPool = Array.from({ length: MAX_HOUSE_LIGHTS }, () => {
    const pl = new THREE.PointLight('#FFD896', 0, 18, 1.15);
    group.add(pl);
    return pl;
  });

  const clockControllers: {
    hourPivot: THREE.Object3D;
    minPivot: THREE.Object3D;
    secPivot?: THREE.Object3D;
  }[] = [];

  const lampControllers: {
    id: string;
    name: string;
    x: number;
    z: number;
    lx: number;
    ly: number;
    lz: number;
    isOn: boolean;
    shadeMat?: THREE.MeshStandardMaterial;
    baseColor: string;
  }[] = [];

  const syncHousePointLights = () => {
    overheadWarmLight.intensity = houseLightsOn ? 14 : 1.5;
    overheadBathLight.intensity = houseLightsOn ? 7 : 0.8;
    let slot = 0;
    for (const lamp of lampControllers) {
      if (lamp.isOn && slot < houseLightPool.length) {
        const pl = houseLightPool[slot++];
        pl.position.set(lamp.lx, lamp.ly, lamp.lz);
        pl.intensity = 18;
      }
    }
    while (slot < houseLightPool.length) {
      houseLightPool[slot++].intensity = 0;
    }
  };

  const bathtubControllers: {
    id: string;
    waterMesh: THREE.Mesh;
    streamMesh: THREE.Mesh;
    rippleMesh: THREE.Mesh;
    levelY: number;
  }[] = [];

  const bedControllers: {
    id: string;
    idleBlanket: THREE.Object3D;
    sleepBlanket: THREE.Object3D;
  }[] = [];

  const twinkleControllers: {
    lampId: string;
    bulbs: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      phase: number;
      baseIntensity: number;
    }>;
  }[] = [];

  const vinylControllers: THREE.Object3D[] = [];
  const displayControllers: DisplayFurnitureController[] = [];

  // ---------- 5. DYNAMIC PLACED FURNITURE ITEMS ----------
  placedList.forEach((pf) => {
    const cat = FURNITURE_BY_ID[pf.catalogId];
    if (!cat) return;
    const isPaintBucket = cat.kind === 'floor_paint' || cat.kind === 'wall_paint';
    if (isPaintBucket && !options.editFurnitureMode) {
      return;
    }

    const posY = pf.y ?? 0;
    const meshGroup = buildFurnitureMesh(cat);
    meshGroup.position.set(pf.x, posY, pf.z);
    meshGroup.rotation.y = pf.rotY;
    meshGroup.userData = {
      ...meshGroup.userData,
      furnitureInstanceId: pf.instanceId,
    };
    group.add(meshGroup);
    furnitureMeshes.set(pf.instanceId, meshGroup);

    if (cat.wallMount) {
      let bestWall: SmartWallGroup | null = null;
      let bestDist = 0.65;
      for (const sw of smartWalls) {
        const d = sw.axis === 'z' ? Math.abs(pf.z - sw.pos) : Math.abs(pf.x - sw.pos);
        const span = sw.axis === 'z' ? pf.x : pf.z;
        if (d < bestDist && span >= sw.minSpan - 0.3 && span <= sw.maxSpan + 0.3) {
          bestDist = d;
          bestWall = sw;
        }
      }
      if (bestWall) {
        bestWall.attachedItems.push(meshGroup);
        meshGroup.visible = bestWall.upperGroup.visible;
      }
    }

    const sinR = Math.sin(pf.rotY);
    const cosR = Math.cos(pf.rotY);
    const toWorld = (lx: number, lz: number) => ({
      wx: pf.x + lx * cosR + lz * sinR,
      wz: pf.z - lx * sinR + lz * cosR,
    });

    if (meshGroup.userData.clockHourPivot && meshGroup.userData.clockMinPivot) {
      clockControllers.push({
        hourPivot: meshGroup.userData.clockHourPivot as THREE.Object3D,
        minPivot: meshGroup.userData.clockMinPivot as THREE.Object3D,
        secPivot: meshGroup.userData.clockSecPivot as THREE.Object3D | undefined,
      });
    }

    if (
      meshGroup.userData.tubWaterMesh &&
      meshGroup.userData.tubStreamMesh &&
      meshGroup.userData.tubRippleMesh
    ) {
      bathtubControllers.push({
        id: pf.instanceId,
        waterMesh: meshGroup.userData.tubWaterMesh as THREE.Mesh,
        streamMesh: meshGroup.userData.tubStreamMesh as THREE.Mesh,
        rippleMesh: meshGroup.userData.tubRippleMesh as THREE.Mesh,
        levelY: 0.28,
      });
    }

    if (meshGroup.userData.bedIdleBlanket && meshGroup.userData.bedSleepBlanket) {
      bedControllers.push({
        id: pf.instanceId,
        idleBlanket: meshGroup.userData.bedIdleBlanket as THREE.Object3D,
        sleepBlanket: meshGroup.userData.bedSleepBlanket as THREE.Object3D,
      });
    }

    if (meshGroup.userData.twinkleBulbs) {
      twinkleControllers.push({
        lampId: pf.instanceId,
        bulbs: meshGroup.userData.twinkleBulbs as Array<{
          mesh: THREE.Mesh;
          mat: THREE.MeshStandardMaterial;
          phase: number;
          baseIntensity: number;
        }>,
      });
    }

    if (meshGroup.userData.vinylDisc) {
      vinylControllers.push(meshGroup.userData.vinylDisc as THREE.Object3D);
    }

    if (
      cat.interactive === 'doll_display' ||
      cat.interactive === 'aquarium_display' ||
      cat.interactive === 'insect_display'
    ) {
      const displayCtrl = populateDisplayFurnitureItems(meshGroup, cat, pf.displayItems);
      if (displayCtrl) {
        displayControllers.push(displayCtrl);
      }
    }

    const isLampItem = cat.interactive === 'lamp' || cat.name.toLowerCase().includes('đèn');
    if (isLampItem) {
      const isOn = options.lampStates?.[pf.instanceId] ?? true;
      const localLight = (meshGroup.userData.lampLightLocalPos as [number, number, number]) || [
        0,
        1.4,
        0,
      ];
      const lPos = toWorld(localLight[0], localLight[2]);
      const shadeMat = meshGroup.userData.lampShadeMat as THREE.MeshStandardMaterial | undefined;
      if (shadeMat) {
        shadeMat.emissiveIntensity = isOn ? 0.78 : 0.04;
        if (
          cat.kind !== 'xmas_tree' &&
          cat.kind !== 'xmas_wreath' &&
          cat.kind !== 'tet_flower_wreath'
        ) {
          shadeMat.color.set(isOn ? cat.color : '#B8ADA0');
        }
      }
      lampControllers.push({
        id: pf.instanceId,
        name: cat.name,
        x: pf.x,
        z: pf.z,
        lx: lPos.wx,
        ly: posY + localLight[1],
        lz: lPos.wz,
        isOn,
        shadeMat,
        baseColor: cat.color,
      });
    }

    let proxyData: Record<string, unknown> = {
      kind: 'furniture',
      furnitureId: pf.instanceId,
      catalogId: pf.catalogId,
    };

    if (isLampItem) {
      const stand = toWorld(0, cat.wallMount ? 0.65 : cat.halfD + 0.52);
      proxyData = {
        kind: 'lamp',
        furnitureId: pf.instanceId,
        catalogId: pf.catalogId,
        label: cat.name,
        tx: THREE.MathUtils.clamp(stand.wx, -12.7, 9.7),
        tz: THREE.MathUtils.clamp(stand.wz, -8.8, 6.8),
      };
    } else if (cat.interactive === 'sofa') {
      const front = toWorld(0, cat.halfD + 0.45);
      const seatLocalZ =
        cat.kind === 'sofa'
          ? 0.22
          : cat.kind === 'armchair'
            ? 0.21
            : cat.kind === 'beanbag_chair'
              ? 0.12
              : cat.kind === 'terrace_swing_egg'
                ? 0.1
                : cat.kind === 'vampire_coffin_sofa'
                  ? 0.08
                  : cat.kind === 'stool_pompompurin'
                    ? 0.04
                    : cat.kind === 'tet_chair'
                      ? 0.08
                      : cat.kind === 'jp_chabudai_tatami'
                        ? -0.55
                        : 0.11;
      const seatPos = toWorld(0, seatLocalZ);
      const seatTopY =
        posY +
        (cat.kind === 'jp_chabudai_tatami' ? 0.14 : (cat.surfaceHeight ?? 0.52));
      proxyData = {
        kind: 'sofa',
        furnitureId: pf.instanceId,
        catalogId: pf.catalogId,
        tx: front.wx,
        tz: front.wz,
        seatX: seatPos.wx,
        seatZ: seatPos.wz,
        seatY: seatTopY,
        sitRotY: pf.rotY,
        colliderId: pf.instanceId,
      };
    } else if (cat.interactive === 'bathtub') {
      const side = toWorld(0, cat.halfD + 0.48);
      const tubSeat = toWorld(-0.2, 0);
      proxyData = {
        kind: 'bathtub',
        furnitureId: pf.instanceId,
        catalogId: pf.catalogId,
        tx: THREE.MathUtils.clamp(side.wx, -12.7, 9.7),
        tz: THREE.MathUtils.clamp(side.wz, -8.8, 6.8),
        seatX: tubSeat.wx,
        seatZ: tubSeat.wz,
        seatY: posY + 0.245,
        sitRotY: pf.rotY + Math.PI / 2,
        colliderId: pf.instanceId,
      };
    } else if (cat.interactive === 'bed') {
      const leftSide = toWorld(-(cat.halfW + 0.48), 0.35);
      const isLeftBlocked =
        leftSide.wx < HOUSE_WALK_BOUNDS.minX + 0.45 ||
        leftSide.wx > HOUSE_WALK_BOUNDS.maxX - 0.45 ||
        leftSide.wz < HOUSE_WALK_BOUNDS.minZ + 0.45 ||
        leftSide.wz > HOUSE_WALK_BOUNDS.maxZ - 0.45;
      const side = isLeftBlocked ? toWorld(cat.halfW + 0.48, 0.35) : leftSide;
      const sleepAnchor = toWorld(0, 0.5);
      proxyData = {
        kind: 'bed',
        furnitureId: pf.instanceId,
        catalogId: pf.catalogId,
        tx: THREE.MathUtils.clamp(side.wx, HOUSE_WALK_BOUNDS.minX + 0.2, HOUSE_WALK_BOUNDS.maxX - 0.2),
        tz: THREE.MathUtils.clamp(side.wz, HOUSE_WALK_BOUNDS.minZ + 0.2, HOUSE_WALK_BOUNDS.maxZ - 0.2),
        seatX: sleepAnchor.wx,
        seatZ: sleepAnchor.wz,
        seatY: posY + 0.65,
        sitRotY: pf.rotY,
        colliderId: pf.instanceId,
      };
    } else if (cat.interactive === 'wardrobe') {
      const front = toWorld(0, cat.halfD + 0.58);
      proxyData = {
        kind: 'wardrobe',
        furnitureId: pf.instanceId,
        catalogId: pf.catalogId,
        tx: front.wx,
        tz: front.wz,
      };
    } else if (cat.interactive === 'microwave' || cat.interactive === 'mini_oven') {
      const front = toWorld(0, cat.halfD + 0.56);
      proxyData = {
        kind: cat.interactive,
        furnitureId: pf.instanceId,
        catalogId: pf.catalogId,
        tx: THREE.MathUtils.clamp(front.wx, -12.7, 9.7),
        tz: THREE.MathUtils.clamp(front.wz, -8.8, 6.8),
      };
    } else if (cat.kind === 'kitchen_l_counter') {
      const front = toWorld(-0.6, 0.3);
      proxyData = {
        kind: 'kitchen_counter',
        furnitureId: pf.instanceId,
        catalogId: pf.catalogId,
        tx: THREE.MathUtils.clamp(front.wx, -12.7, 9.7),
        tz: THREE.MathUtils.clamp(front.wz, -8.8, 6.8),
      };
    } else if (
      cat.interactive === 'doll_display' ||
      cat.interactive === 'aquarium_display' ||
      cat.interactive === 'insect_display'
    ) {
      const front = toWorld(0, cat.halfD + 0.6);
      proxyData = {
        kind: cat.interactive,
        furnitureId: pf.instanceId,
        catalogId: pf.catalogId,
        tx: THREE.MathUtils.clamp(front.wx, -12.7, 9.7),
        tz: THREE.MathUtils.clamp(front.wz, -8.8, 6.8),
      };
    }

    if (cat.kind === 'kitchen_l_counter') {
      const backCenter = toWorld(-0.03, -1.69);
      const rightCenter = toWorld(1.27, 0.95);
      addBoxProxy(meshGroup, [3.6, 1.1, 1.08], [-0.03, 0.55, -1.69], proxyData, clickTargets);
      addBoxProxy(meshGroup, [1.08, 1.1, 4.35], [1.27, 0.55, 0.95], proxyData, clickTargets);
      if (posY < 0.25) {
        colliders.push({
          type: 'box',
          id: `${pf.instanceId}_back`,
          x: backCenter.wx,
          z: backCenter.wz,
          hw: 1.82,
          hd: 0.56,
          rotY: pf.rotY,
        });
        colliders.push({
          type: 'box',
          id: `${pf.instanceId}_right`,
          x: rightCenter.wx,
          z: rightCenter.wz,
          hw: 0.56,
          hd: 2.22,
          rotY: pf.rotY,
        });
      }
    } else {
      const isMiniDecor =
        !cat.wallMount && !cat.surfaceHeight && Math.max(cat.halfW, cat.halfD) <= 0.26;
      const isPcSetup = cat.kind === 'desktop_pc_set';
      const proxyCenterY = cat.wallMount ? cat.mountHeight ?? 1.8 : 0.65;
      const proxyH = isMiniDecor
        ? 0.42
        : isPcSetup
          ? 0.62
          : cat.surfaceHeight
            ? Math.max(0.55, cat.surfaceHeight)
            : 1.3;
      addBoxProxy(
        meshGroup,
        [
          Math.max(isMiniDecor ? 0.24 : 0.7, cat.halfW * 2),
          proxyH,
          Math.max(isMiniDecor ? 0.24 : 0.45, cat.halfD * 2),
        ],
        [0, cat.wallMount ? proxyCenterY : proxyH / 2, 0],
        proxyData,
        clickTargets,
      );
      if (!cat.walkable && posY < 0.25) {
        colliders.push({
          type: 'box',
          id: pf.instanceId,
          x: pf.x,
          z: pf.z,
          hw: cat.halfW,
          hd: cat.halfD,
          rotY: pf.rotY,
        });
      }
    }
  });

  syncHousePointLights();

  // Front exit doormat at doorway (-1.8, 6.95)
  const doormat = new THREE.Mesh(
    new RoundedBoxGeometry(1.85, 0.03, 0.92, 2, 0.015),
    clayMat('#C9735B', 0.8),
  );
  doormat.position.set(-1.8, 0.022, 6.95);
  const matTrim = new THREE.Mesh(
    new RoundedBoxGeometry(1.55, 0.036, 0.68, 2, 0.012),
    clayMat('#F4DEC8', 0.82),
  );
  matTrim.position.set(-1.8, 0.024, 6.95);
  ownedGeometries.push(doormat.geometry, matTrim.geometry);
  group.add(doormat, matTrim);

  addBoxProxy(
    group,
    [2.1, 1.3, 1.1],
    [-1.8, 0.65, 7.15],
    { kind: 'exit', tx: -1.8, tz: 6.95 },
    clickTargets,
  );

  let prevElapsed = 0;

  const resolveCollision = (rawX: number, rawZ: number, radius = 0.34) => {
    let x = THREE.MathUtils.clamp(rawX, HOUSE_WALK_BOUNDS.minX, HOUSE_WALK_BOUNDS.maxX);
    let z = THREE.MathUtils.clamp(rawZ, HOUSE_WALK_BOUNDS.minZ, HOUSE_WALK_BOUNDS.maxZ);

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (c.type === 'box' && c.hw && c.hd) {
          const rotY = c.rotY ?? 0;
          if (Math.abs(rotY) > 0.001) {
            const cos = Math.cos(rotY);
            const sin = Math.sin(rotY);
            const dx = x - c.x;
            const dz = z - c.z;
            const lx = dx * cos - dz * sin;
            const lz = dx * sin + dz * cos;
            const eX = c.hw + radius;
            const eZ = c.hd + radius;
            if (Math.abs(lx) < eX && Math.abs(lz) < eZ) {
              const ox = eX - Math.abs(lx);
              const oz = eZ - Math.abs(lz);
              let plx = lx;
              let plz = lz;
              if (ox < oz) {
                plx = lx >= 0 ? eX : -eX;
              } else {
                plz = lz >= 0 ? eZ : -eZ;
              }
              x = c.x + (plx * cos + plz * sin);
              z = c.z + (-plx * sin + plz * cos);
            }
          } else {
            const eX = c.hw + radius;
            const eZ = c.hd + radius;
            const dx = x - c.x;
            const dz = z - c.z;
            if (Math.abs(dx) < eX && Math.abs(dz) < eZ) {
              const ox = eX - Math.abs(dx);
              const oz = eZ - Math.abs(dz);
              if (ox < oz) {
                x = c.x + (dx >= 0 ? eX : -eX);
              } else {
                z = c.z + (dz >= 0 ? eZ : -eZ);
              }
            }
          }
        } else if (c.type === 'circle' && c.r) {
          const dx = x - c.x;
          const dz = z - c.z;
          const minDist = c.r + radius;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDist * minDist && distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const push = minDist / dist;
            x = c.x + dx * push;
            z = c.z + dz * push;
          }
        }
      }
      x = THREE.MathUtils.clamp(x, HOUSE_WALK_BOUNDS.minX, HOUSE_WALK_BOUNDS.maxX);
      z = THREE.MathUtils.clamp(z, HOUSE_WALK_BOUNDS.minZ, HOUSE_WALK_BOUNDS.maxZ);
    }

    return { x, z };
  };

  return {
    group,
    groundMesh,
    clickTargets,
    colliders,
    doors,
    wallSurfaces: wallSnapList,
    furnitureMeshes,
    setHouseLightsOn: (on: boolean) => {
      houseLightsOn = on;
      syncHousePointLights();
    },
    getHouseLightsOn: () => houseLightsOn,
    setLampOn: (instanceId: string, on: boolean) => {
      const lamp = lampControllers.find((l) => l.id === instanceId);
      if (!lamp) return;
      lamp.isOn = on;
      if (lamp.shadeMat) {
        lamp.shadeMat.emissiveIntensity = on ? 0.78 : 0.04;
        lamp.shadeMat.color.set(on ? lamp.baseColor : '#B8ADA0');
      }
      syncHousePointLights();
    },
    getHouseLamps: () =>
      lampControllers.map((l) => ({
        id: l.id,
        name: l.name,
        x: l.x,
        z: l.z,
        isOn: l.isOn,
      })),
    setActiveBathtub: (instanceId: string | null) => {
      activeBathtubId = instanceId;
    },
    setActiveBed: (instanceId: string | null) => {
      for (const b of bedControllers) {
        const active = b.id === instanceId;
        b.idleBlanket.visible = !active;
        b.sleepBlanket.visible = active;
      }
    },
    resolveCollision,
    update: (elapsed, context) => {
      const dt = Math.min(Math.max(elapsed - prevElapsed, 0.001), 0.05);
      prevElapsed = elapsed;

      // 1. Live clock hands
      if (clockControllers.length > 0) {
        const now = new Date();
        const sec = now.getSeconds() + now.getMilliseconds() / 1000;
        const min = now.getMinutes() + sec / 60;
        const hr = (now.getHours() % 12) + min / 60;
        const secAng = -(sec / 60) * Math.PI * 2;
        const minAng = -(min / 60) * Math.PI * 2;
        const hrAng = -(hr / 12) * Math.PI * 2;
        for (const ck of clockControllers) {
          ck.hourPivot.rotation.z = hrAng;
          ck.minPivot.rotation.z = minAng;
          if (ck.secPivot) ck.secPivot.rotation.z = secAng;
        }
      }

      // 1b. Twinkle fairy lights & vinyl platter
      for (const tw of twinkleControllers) {
        const lamp = lampControllers.find((l) => l.id === tw.lampId);
        const lit = lamp ? lamp.isOn : true;
        const seenMats = new Set<THREE.MeshStandardMaterial>();
        for (let b = 0; b < tw.bulbs.length; b++) {
          const bulb = tw.bulbs[b];
          const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.8 + bulb.phase);
          bulb.mesh.scale.setScalar(lit ? 0.9 + wave * 0.28 : 0.85);
          if (!seenMats.has(bulb.mat)) {
            seenMats.add(bulb.mat);
            bulb.mat.emissiveIntensity = lit ? bulb.baseIntensity * (0.78 + wave * 0.42) : 0.05;
          }
        }
      }
      for (const disc of vinylControllers) {
        disc.rotation.y = elapsed * 1.45;
      }

      if (displayControllers.length > 0) {
        updateDisplayFurnitureAnimation(displayControllers, elapsed);
      }

      // 2. Flowing faucet stream & rising bathtub soak water
      for (const tb of bathtubControllers) {
        const isBathing = activeBathtubId === tb.id;
        const targetWaterY = isBathing ? 0.645 : 0.28;
        tb.levelY = THREE.MathUtils.damp(tb.levelY, targetWaterY, isBathing ? 4.8 : 3.5, dt);
        tb.waterMesh.position.y = tb.levelY + Math.sin(elapsed * 2.4) * 0.004;
        const waterSurfaceY = tb.waterMesh.position.y + 0.03;
        const streamLen = Math.max(0.08, 1.04 - waterSurfaceY);
        const pulse = 1 + Math.sin(elapsed * 14) * 0.08;
        const thickness = (isBathing ? 1.22 : 0.86) * pulse;
        tb.streamMesh.scale.set(thickness, streamLen / 0.72, thickness);
        tb.streamMesh.position.y = waterSurfaceY + streamLen * 0.5;
        const ripCycle = (elapsed * 1.35) % 1;
        const ripScale = 0.7 + ripCycle * (isBathing ? 3.2 : 2.1);
        tb.rippleMesh.scale.setScalar(ripScale);
        tb.rippleMesh.position.y = waterSurfaceY + 0.008;
        const ripMat = tb.rippleMesh.material as THREE.MeshBasicMaterial;
        ripMat.opacity = (1 - ripCycle) * (isBathing ? 0.85 : 0.62);
      }

      // 3. Smooth door swing animation
      for (const dc of doorControllers) {
        const target = dc.handle.isOpen ? dc.openAngle : dc.closedAngle;
        if (Math.abs(dc.currentAngle - target) > 0.002) {
          dc.currentAngle = THREE.MathUtils.damp(dc.currentAngle, target, 9, dt);
          dc.pivot.rotation.y = dc.currentAngle;
        }
      }

      // 4. Smart Wall Cutaway (outer camera-facing walls + interior walls occluding player)
      const camPos = context?.cameraPos;
      const pPos = context?.playerPos;
      if (camPos) {
        for (const sw of smartWalls) {
          let shouldHide = false;
          if (sw.outerSide !== undefined) {
            if (sw.axis === 'z') {
              shouldHide =
                sw.outerSide === 1 ? camPos.z > sw.pos - 2.2 : camPos.z < sw.pos + 2.2;
            } else {
              shouldHide =
                sw.outerSide === 1 ? camPos.x > sw.pos - 2.2 : camPos.x < sw.pos + 2.2;
            }
          } else if (pPos) {
            if (sw.axis === 'z') {
              const denom = pPos.z - camPos.z;
              if (Math.abs(denom) > 0.001) {
                const t = (sw.pos - camPos.z) / denom;
                if (t > 0.02 && t < 0.995) {
                  const crossX = camPos.x + (pPos.x - camPos.x) * t;
                  const crossY = camPos.y + (0.35 - camPos.y) * t;
                  if (
                    crossX >= sw.minSpan - 1.4 &&
                    crossX <= sw.maxSpan + 1.4 &&
                    crossY < WALL_H + 0.35
                  ) {
                    shouldHide = true;
                  }
                }
              }
              if (
                !shouldHide &&
                Math.sign(camPos.z - sw.pos) !== Math.sign(pPos.z - sw.pos) &&
                Math.abs(pPos.z - sw.pos) < 1.9 &&
                pPos.x >= sw.minSpan - 1.1 &&
                pPos.x <= sw.maxSpan + 1.1
              ) {
                shouldHide = true;
              }
            } else {
              const denom = pPos.x - camPos.x;
              if (Math.abs(denom) > 0.001) {
                const t = (sw.pos - camPos.x) / denom;
                if (t > 0.02 && t < 0.995) {
                  const crossZ = camPos.z + (pPos.z - camPos.z) * t;
                  const crossY = camPos.y + (0.35 - camPos.y) * t;
                  if (
                    crossZ >= sw.minSpan - 1.4 &&
                    crossZ <= sw.maxSpan + 1.4 &&
                    crossY < WALL_H + 0.35
                  ) {
                    shouldHide = true;
                  }
                }
              }
              if (
                !shouldHide &&
                Math.sign(camPos.x - sw.pos) !== Math.sign(pPos.x - sw.pos) &&
                Math.abs(pPos.x - sw.pos) < 1.9 &&
                pPos.z >= sw.minSpan - 1.1 &&
                pPos.z <= sw.maxSpan + 1.1
              ) {
                shouldHide = true;
              }
            }
          }

          const targetScale = shouldHide ? 0.001 : 1;
          if (Math.abs(sw.currentScaleY - targetScale) > 0.002) {
            sw.currentScaleY = THREE.MathUtils.damp(sw.currentScaleY, targetScale, 12, dt);
            sw.upperGroup.scale.y = sw.currentScaleY;
          }
          const isVis = sw.currentScaleY > 0.04;
          sw.upperGroup.visible = isVis;
          const itemsVis = sw.currentScaleY > 0.55;
          for (const item of sw.attachedItems) {
            item.visible = itemsVis;
          }
        }
      }
    },
    dispose: () => {
      disposables.forEach((t) => {
        if (!t.userData?.sharedCache) t.dispose();
      });
      ownedGeometries.forEach((g) => g.dispose());
      ownedMaterials.forEach((m) => m.dispose());
    },
  };
}
