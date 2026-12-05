import * as THREE from 'three';
import { FURNITURE_BY_ID } from '../data/furnitureCatalog';
import type { HouseWallSurface, PlacedFurniture } from '../types/furniture';

export function clampDropIntoHouse(
  rawX: number,
  rawZ: number,
): { x: number; z: number } {
  return {
    x: Math.max(-12.6, Math.min(9.6, rawX)),
    z: Math.max(-8.6, Math.min(6.6, rawZ)),
  };
}

export function getWallItemHalfHeight(kind: string): number {
  switch (kind) {
    case 'wall_clock':
      return 0.42;
    case 'wall_calendar':
    case 'wall_calendar_tet':
      return 0.45;
    case 'tet_couplets':
      return 0.72;
    case 'xmas_wreath':
    case 'tet_flower_wreath':
      return 0.48;
    case 'succulent_shelf':
      return 0.28;
    case 'wall_lamp':
      return 0.24;
    case 'wall_tv':
      return 0.56;
    case 'wall_pinboard':
      return 0.44;
    case 'wall_gallery_frames':
      return 0.42;
    case 'wall_mirror_arch':
      return 0.62;
    case 'wall_lamp_pompompurin':
      return 0.34;
    default:
      return 0.65;
  }
}

export function getFloorObstacleMaxTop(
  cat: (typeof FURNITURE_BY_ID)[string],
  baseY: number,
): number {
  switch (cat.kind) {
    case 'wardrobe':
      return baseY + 2.82;
    case 'fridge':
      return baseY + 2.32;
    case 'vanity_sink':
      return baseY + 2.38;
    case 'xmas_tree':
      return baseY + 2.35;
    case 'dish_cabinet':
      return baseY + 2.22;
    case 'bookshelf':
    case 'floor_lamp':
      return baseY + 2.1;
    case 'vampire_coffin_sofa':
    case 'candelabra_gothic':
      return baseY + 1.88;
    case 'tet_mai_pot':
    case 'tet_peach_pot':
      return baseY + 1.68;
    case 'terrace_swing_egg':
      return baseY + 2.18;
    case 'cat_tree_tower':
      return baseY + 1.56;
    case 'tet_lantern_lamp':
      return baseY + 1.55;
    case 'cozy_fireplace':
      return baseY + 1.48;
    case 'jp_hinoki_shoji_onsen':
      return baseY + 1.54;
    case 'bed_pompompurin':
      return baseY + 1.46;
    case 'jp_chabudai_tatami':
      return baseY + 0.58;
    case 'shelf_pompompurin':
      return baseY + 1.42;
    case 'xmas_snowman':
    case 'fish_aquarium':
      return baseY + 1.38;
    case 'kitchen_l_counter':
      return baseY + 1.12;
    case 'office_swivel_chair':
      return baseY + 1.24;
    case 'piano_keyboard':
      return baseY + 1.05;
    case 'white_study_chair':
      return baseY + 0.96;
    case 'plush_bear_giant':
      return baseY + 0.72;
    case 'stool_pompompurin':
      return baseY + 0.56;
    case 'desktop_pc_set':
      return baseY + 0.54;
    case 'study_desk_lamp':
      return baseY + 0.48;
    case 'picnic_gingham_set':
      return baseY + 0.42;
    case 'coffee_maker_bar':
      return baseY + 0.36;
    case 'toast_toaster_set':
      return baseY + 0.26;
    case 'pudding_flan_plate':
      return baseY + 0.22;
    case 'study_laptop':
    case 'headphone_stand':
    case 'art_supply_rack':
    case 'pen_holder':
    case 'book_stack':
    case 'table_snack_tray':
    case 'pencil_case':
    case 'open_book':
      return baseY + 0.34;
    default:
      return baseY + (cat.surfaceHeight ?? 1.05);
  }
}

export function snapPointToNearestWall(
  px: number,
  pz: number,
  cat: (typeof FURNITURE_BY_ID)[string],
  cameraPos: THREE.Vector3,
  surfaces: HouseWallSurface[],
  placedFurniture: PlacedFurniture[],
  selectedId: string,
  preferredWallId?: string,
  hitY?: number,
  currentOffsetY?: number,
): { x: number; z: number; rotY: number; y?: number; blocked?: boolean } {
  const upSurfaces = surfaces.filter((s) => s.isUp());
  let candidates = upSurfaces.length > 0 ? upSurfaces : surfaces;
  if (preferredWallId) {
    const wallMatched = candidates.filter((s) => s.wallGroupId === preferredWallId);
    if (wallMatched.length > 0) candidates = wallMatched;
  }
  if (candidates.length === 0) return { x: px, z: pz, rotY: 0, blocked: true };

  let best: HouseWallSurface | null = null;
  let bestSpan = 0;
  let bestDist = Infinity;

  for (const w of candidates) {
    const spanLen = w.maxSpan - w.minSpan;
    if (spanLen < cat.halfW * 1.75) continue;
    const pad = Math.min(cat.halfW + 0.04, spanLen * 0.45);
    const rawSpan = w.axis === 'z' ? px : pz;
    const clampedSpan = THREE.MathUtils.clamp(
      rawSpan,
      w.minSpan + pad,
      w.maxSpan - pad,
    );
    const wx = w.axis === 'z' ? clampedSpan : w.pos;
    const wz = w.axis === 'z' ? w.pos : clampedSpan;
    const dist = Math.hypot(px - wx, pz - wz);
    if (dist < bestDist) {
      bestDist = dist;
      best = w;
      bestSpan = clampedSpan;
    }
  }

  if (!best) return { x: px, z: pz, rotY: 0, blocked: true };

  const side =
    best.outerSide !== undefined
      ? -best.outerSide
      : best.axis === 'z'
        ? cameraPos.z >= best.pos
          ? 1
          : -1
        : cameraPos.x >= best.pos
          ? 1
          : -1;
  const offset = best.thickness / 2 + 0.03;
  const rotY =
    best.axis === 'z'
      ? side > 0
        ? 0
        : Math.PI
      : side > 0
        ? Math.PI / 2
        : -Math.PI / 2;
  const outX = best.axis === 'z' ? bestSpan : best.pos + side * offset;
  const outZ = best.axis === 'z' ? best.pos + side * offset : bestSpan;

  const baseMountY = cat.mountHeight ?? 1.8;
  const halfH = getWallItemHalfHeight(cat.kind);
  const minCenterY = cat.kind.startsWith('window_') ? 1.35 : 0.65 + halfH;
  const maxCenterY = 2.95 - halfH;
  const desiredCenterY =
    hitY !== undefined && hitY > 0.3
      ? THREE.MathUtils.clamp(hitY, minCenterY, maxCenterY)
      : THREE.MathUtils.clamp(baseMountY + (currentOffsetY ?? 0), minCenterY, maxCenterY);
  const nextYOffset = Number((desiredCenterY - baseMountY).toFixed(2));

  for (const other of placedFurniture) {
    if (other.instanceId === selectedId) continue;
    const oCat = FURNITURE_BY_ID[other.catalogId];
    if (!oCat || oCat.kind === 'floor_paint' || oCat.kind === 'wall_paint') continue;
    if (oCat.wallMount) {
      const otherAxisPos = best.axis === 'z' ? other.z : other.x;
      if (Math.abs(otherAxisPos - best.pos) > best.thickness / 2 + 0.25) continue;
      const sameSideOrWindow =
        cat.kind.startsWith('window_') ||
        oCat.kind.startsWith('window_') ||
        (best.axis === 'z'
          ? Math.sign(other.z - best.pos) === side
          : Math.sign(other.x - best.pos) === side);
      if (!sameSideOrWindow) continue;
      const otherSpan = best.axis === 'z' ? other.x : other.z;
      const otherHalfH = getWallItemHalfHeight(oCat.kind);
      const otherCenterY = (oCat.mountHeight ?? 1.8) + (other.y ?? 0);
      if (
        Math.abs(otherSpan - bestSpan) < cat.halfW + oCat.halfW + 0.04 &&
        Math.abs(otherCenterY - desiredCenterY) < halfH + otherHalfH + 0.04
      ) {
        return { x: outX, z: outZ, rotY, blocked: true };
      }
    } else {
      const otherTopY = getFloorObstacleMaxTop(oCat, other.y ?? 0);
      if (otherTopY <= desiredCenterY - halfH + 0.04) continue;
      const sinR = Math.abs(Math.sin(other.rotY));
      const cosR = Math.abs(Math.cos(other.rotY));
      const effHalfX = oCat.halfW * cosR + oCat.halfD * sinR;
      const effHalfZ = oCat.halfW * sinR + oCat.halfD * cosR;
      const perpDist =
        best.axis === 'z' ? (other.z - best.pos) * side : (other.x - best.pos) * side;
      const perpExtent = best.axis === 'z' ? effHalfZ : effHalfX;
      if (perpDist > -0.15 && perpDist - perpExtent < best.thickness / 2 + 0.55) {
        const otherSpan = best.axis === 'z' ? other.x : other.z;
        const otherSpanHalf = best.axis === 'z' ? effHalfX : effHalfZ;
        if (Math.abs(otherSpan - bestSpan) < cat.halfW + otherSpanHalf - 0.05) {
          return { x: outX, z: outZ, rotY, blocked: true };
        }
      }
    }
  }

  return {
    x: outX,
    z: outZ,
    rotY,
    y: Math.abs(nextYOffset) > 0.01 ? nextYOffset : 0,
    blocked: false,
  };
}
