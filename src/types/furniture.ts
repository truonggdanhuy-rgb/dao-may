export type FurnitureCategory =
  | 'wall'
  | 'seating'
  | 'cabinet'
  | 'electric'
  | 'other';

export type FurnitureKind =
  | 'sofa'
  | 'armchair'
  | 'coffee_table'
  | 'tv_stand'
  | 'table_tv'
  | 'rug_round'
  | 'bed'
  | 'wardrobe'
  | 'nightstand'
  | 'bookshelf'
  | 'wooden_table'
  | 'wooden_chair'
  | 'dining_table'
  | 'dining_chair'
  | 'fridge'
  | 'dish_cabinet'
  | 'kitchen_l_counter'
  | 'floor_lamp'
  | 'table_lamp'
  | 'wall_lamp'
  | 'potted_plant'
  | 'plant_fiddle'
  | 'plant_snake'
  | 'flower_basket'
  | 'bathtub'
  | 'vanity_sink'
  | 'window_single'
  | 'window_double'
  | 'window_curtain'
  | 'wall_clock'
  | 'wall_calendar'
  | 'wall_calendar_tet'
  | 'tet_couplets'
  | 'tet_mai_pot'
  | 'tet_peach_pot'
  | 'tet_tea_table'
  | 'tet_chair'
  | 'tet_five_fruit_tray'
  | 'tet_banh_chung'
  | 'tet_lantern_lamp'
  | 'tet_rug_red'
  | 'tet_vase_blossom'
  | 'tet_flower_wreath'
  | 'tea_set_ceramic'
  | 'xmas_tree'
  | 'xmas_snowman'
  | 'xmas_wreath'
  | 'xmas_gift_boxes'
  | 'moon_lamp'
  | 'bonsai_zen'
  | 'vinyl_corner'
  | 'succulent_shelf'
  | 'wall_tv'
  | 'microwave'
  | 'mini_oven'
  | 'white_desk'
  | 'white_study_chair'
  | 'office_swivel_chair'
  | 'study_laptop'
  | 'desktop_pc_set'
  | 'wall_pinboard'
  | 'study_desk_lamp'
  | 'pen_holder'
  | 'art_supply_rack'
  | 'pencil_case'
  | 'book_stack'
  | 'open_book'
  | 'headphone_stand'
  | 'table_snack_tray'
  | 'cozy_fireplace'
  | 'fish_aquarium'
  | 'beanbag_chair'
  | 'cat_tree_tower'
  | 'wall_gallery_frames'
  | 'wall_mirror_arch'
  | 'plush_bear_giant'
  | 'coffee_maker_bar'
  | 'toast_toaster_set'
  | 'piano_keyboard'
  | 'record_shelf_cabinet'
  | 'terrace_swing_egg'
  | 'bed_pompompurin'
  | 'shelf_pompompurin'
  | 'stool_pompompurin'
  | 'pudding_flan_plate'
  | 'wall_lamp_pompompurin'
  | 'vampire_coffin_sofa'
  | 'candelabra_gothic'
  | 'picnic_gingham_set'
  | 'doll_shelf_small'
  | 'doll_shelf_large'
  | 'aquarium_small'
  | 'aquarium_large'
  | 'insect_display_small'
  | 'insect_display_large'
  | 'floor_paint'
  | 'wall_paint'
  | 'jp_chabudai_tatami'
  | 'jp_hinoki_shoji_onsen';

export type PaintPattern =
  | 'wood_plank'
  | 'checker_tile'
  | 'terrazzo'
  | 'matte_wainscot'
  | 'stripes'
  | 'polka_dot';

export interface PaintStyleSpec {
  target: 'floor' | 'wall';
  pattern: PaintPattern;
  primary: string;
  secondary: string;
  roughness?: number;
}

export type FurnitureDisplayKind = 'doll' | 'fish' | 'insect';

export interface FurnitureDisplayItem {
  slotIndex: number;
  kind: FurnitureDisplayKind;
  itemId: string;
  metric?: number;
}

export interface FurnitureCatalogItem {
  id: string;
  kind: FurnitureKind;
  category: FurnitureCategory;
  name: string;
  price: number;
  color: string;
  accentColor?: string;
  halfW: number;
  halfD: number;
  walkable?: boolean;
  wallMount?: boolean;
  mountHeight?: number;
  surfaceHeight?: number;
  paintSpec?: PaintStyleSpec;
  displayCapacity?: number;
  blueprintOnly?: boolean;
  interactive?:
    | 'wardrobe'
    | 'bed'
    | 'sofa'
    | 'bathtub'
    | 'lamp'
    | 'microwave'
    | 'mini_oven'
    | 'doll_display'
    | 'aquarium_display'
    | 'insect_display';
}

export interface PlacedFurniture {
  instanceId: string;
  catalogId: string;
  x: number;
  z: number;
  y?: number;
  rotY: number;
  displayItems?: FurnitureDisplayItem[];
}

export type HouseRoomId = 'living' | 'bedroom' | 'backroom' | 'kitchen' | 'bath';

export interface HouseCollider {
  type: 'box' | 'circle';
  id?: string;
  x: number;
  z: number;
  hw?: number;
  hd?: number;
  r?: number;
  rotY?: number;
}

export interface HouseDoorHandle {
  id: string;
  label: string;
  x: number;
  z: number;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
}

export interface HouseWallSurface {
  id: string;
  wallGroupId: string;
  axis: 'x' | 'z';
  pos: number;
  minSpan: number;
  maxSpan: number;
  thickness: number;
  outerSide?: 1 | -1;
  isUp: () => boolean;
}

export interface HouseLampInfo {
  id: string;
  name: string;
  x: number;
  z: number;
  isOn: boolean;
}
