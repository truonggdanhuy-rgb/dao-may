export type TownBuildingId =
  | 'mayor'
  | 'blueprint'
  | 'blacksmith'
  | 'restaurant'
  | 'grocery'
  | 'accessories'
  | 'fashion'
  | 'pets'
  | 'creatures';

export interface ShopPlacementSpec {
  id: TownBuildingId;
  x: number;
  z: number;
  rotY: number;
  npcLocalX: number;
  npcLocalZ: number;
}

/**
 * Single source of truth for all 9 inward-facing U-shaped town buildings
 * arranged in a scenic Mondstadt horseshoe around the Fountain at (14.5, -26.8).
 * Every building's +Z open doorway faces clearly inward into the plaza!
 */
export const TOWN_SHOP_PLACEMENTS: Record<TownBuildingId, ShopPlacementSpec> = {
  mayor: {
    id: 'mayor',
    x: 14.2,
    z: -38.8,
    rotY: 0.02,
    npcLocalX: 0,
    npcLocalZ: -1.16,
  },
  blueprint: {
    id: 'blueprint',
    x: 5.6,
    z: -33.8,
    rotY: Math.atan2(14.5 - 5.6, -26.8 - -33.8), // ~0.90 rad (SE toward Fountain)
    npcLocalX: 0.55,
    npcLocalZ: -0.95,
  },
  blacksmith: {
    id: 'blacksmith',
    x: 3.4,
    z: -27.2,
    rotY: Math.atan2(14.5 - 3.4, -26.8 - -27.2), // ~1.53 rad (East toward Fountain)
    npcLocalX: 0.65,
    npcLocalZ: -0.92,
  },
  restaurant: {
    id: 'restaurant',
    x: 4.8,
    z: -19.8,
    rotY: Math.atan2(11.6 - 4.8, -18.5 - -19.8), // ~1.38 rad (ENE toward Dining Tables)
    npcLocalX: 0.62,
    npcLocalZ: -1.14,
  },
  grocery: {
    id: 'grocery',
    x: 18.4,
    z: -15.4,
    rotY: Math.atan2(12.5 - 18.4, -24.5 - -15.4), // ~-2.56 rad (NNW inward into Plaza!)
    npcLocalX: -0.45,
    npcLocalZ: -1.15,
  },
  accessories: {
    id: 'accessories',
    x: 24.0,
    z: -19.0,
    rotY: Math.atan2(15.0 - 24.0, -24.8 - -19.0), // ~-2.14 rad (WNW inward into Plaza!)
    npcLocalX: -0.4,
    npcLocalZ: -1.14,
  },
  fashion: {
    id: 'fashion',
    x: 26.2,
    z: -24.8,
    rotY: Math.atan2(14.5 - 26.2, -26.8 - -24.8), // ~-1.74 rad (West toward Fountain)
    npcLocalX: 0.6,
    npcLocalZ: -1.15,
  },
  pets: {
    id: 'pets',
    x: 25.6,
    z: -30.8,
    rotY: Math.atan2(14.5 - 25.6, -26.8 - -30.8), // ~-1.22 rad (WSW toward Fountain)
    npcLocalX: -0.45,
    npcLocalZ: -1.15,
  },
  creatures: {
    id: 'creatures',
    x: 21.2,
    z: -36.2,
    rotY: Math.atan2(14.5 - 21.2, -26.8 - -36.2), // ~-0.62 rad (SW toward Fountain)
    npcLocalX: -0.35,
    npcLocalZ: -1.15,
  },
};

export type TownNpcAnimalSpecies =
  | 'owl'
  | 'cat'
  | 'bear'
  | 'bunny'
  | 'duck'
  | 'deer'
  | 'fox'
  | 'dog'
  | 'frog';

export type TownNpcHatKind =
  | 'mayor-tophat'
  | 'beret'
  | 'forge-bandana'
  | 'chef-toque'
  | 'straw-hat'
  | 'bow'
  | 'glasses'
  | 'none';

export interface TownNpcSpec {
  id: TownBuildingId;
  name: string;
  roleTitle: string;
  buildingName: string;
  accentColor: string;
  species: TownNpcAnimalSpecies;
  furColor: string;
  secondaryColor: string;
  outfitColor: string;
  apronColor?: string;
  hatKind: TownNpcHatKind;
  greeting: string;
}

export const TOWN_NPC_SPECS: TownNpcSpec[] = [
  {
    id: 'mayor',
    name: 'Barnaby',
    roleTitle: 'Thị trưởng Đảo Mây',
    buildingName: 'Tòa Thị Chính',
    accentColor: '#366886',
    species: 'owl',
    furColor: '#7C6454',
    secondaryColor: '#F3E5CE',
    outfitColor: '#2B5B7A',
    apronColor: '#E5BC5B',
    hatKind: 'mayor-tophat',
    greeting:
      'Chào mừng công dân Đảo Mây! Ta là Thị trưởng Barnaby. Bạn có thể đặt tên thị trấn và nhận quà Xu Mây mỗi ngày tại đây.',
  },
  {
    id: 'blueprint',
    name: 'Milo',
    roleTitle: 'Kiến trúc sư trưởng',
    buildingName: 'Xưởng Chế Tạo Bản Vẽ',
    accentColor: '#437C73',
    species: 'cat',
    furColor: '#E69F5C',
    secondaryColor: '#FFF3DF',
    outfitColor: '#3D7870',
    apronColor: '#C98A52',
    hatKind: 'glasses',
    greeting:
      'Meow! Tôi là Milo. Hãy mua bản vẽ kiến trúc với giá 1 Xu Mây, sau đó kết hợp nguyên liệu để tự tay chế tạo thành phẩm!',
  },
  {
    id: 'blacksmith',
    name: 'Bruno',
    roleTitle: 'Thợ rèn kỳ cựu',
    buildingName: 'Xưởng Rèn',
    accentColor: '#A14635',
    species: 'bear',
    furColor: '#6E4C3B',
    secondaryColor: '#D9C2A8',
    outfitColor: '#4A505A',
    apronColor: '#8B4F2E',
    hatKind: 'forge-bandana',
    greeting:
      'Khà khà! Lò rèn luôn đỏ lửa! Cần cuốc đào khoáng, rìu gỗ, cần câu hay thỏi sắt rèn thì cứ ghé quầy của chú Bruno nhé.',
  },
  {
    id: 'restaurant',
    name: 'Coco',
    roleTitle: 'Đầu bếp tiệm ăn',
    buildingName: 'Quán Ăn',
    accentColor: '#B84A4A',
    species: 'bunny',
    furColor: '#FFF4EB',
    secondaryColor: '#FFB3C1',
    outfitColor: '#C94D4D',
    apronColor: '#FFFDF8',
    hatKind: 'chef-toque',
    greeting:
      'Chào bạn nhỏ! Bếp của Coco thơm lừng bánh bơ và súp nấm nóng hổi rồi đây. Ăn một bữa thật ngon để hồi đầy Sức khỏe nhé!',
  },
  {
    id: 'grocery',
    name: 'Pip',
    roleTitle: 'Chủ tiệm tạp hóa',
    buildingName: 'Tiệm Tạp Hóa',
    accentColor: '#D67A38',
    species: 'duck',
    furColor: '#FCE068',
    secondaryColor: '#FFF8DF',
    outfitColor: '#E07D38',
    apronColor: '#6CB86B',
    hatKind: 'straw-hat',
    greeting:
      'Quạc quạc! Nông sản tươi ngon, hạt giống, mật ong và gỗ thông đây! Bạn cũng có thể bán lại đồ thừa cho Pip để kiếm thêm Xu Mây.',
  },
  {
    id: 'accessories',
    name: 'Lily',
    roleTitle: 'Chủ tiệm phụ kiện',
    buildingName: 'Tiệm Phụ Kiện',
    accentColor: '#6770BA',
    species: 'deer',
    furColor: '#C98F63',
    secondaryColor: '#F7E7CE',
    outfitColor: '#6C76C4',
    apronColor: '#F4A2C4',
    hatKind: 'bow',
    greeting:
      'Xin chào! Lily có nhiều món phụ kiện cầm tay siêu xinh như Ô Dù Hoa và Đèn Lồng Sao nè — mua xong mang thử lên người ngay luôn nhé!',
  },
  {
    id: 'fashion',
    name: 'Chloe',
    roleTitle: 'Nhà thiết kế thời trang',
    buildingName: 'Tiệm Thời Trang',
    accentColor: '#9E4770',
    species: 'fox',
    furColor: '#E87448',
    secondaryColor: '#FFF6EB',
    outfitColor: '#A84B78',
    apronColor: '#F3D27A',
    hatKind: 'beret',
    greeting:
      'Bonjour! Ghé tiệm may của Chloe để chọn áo váy sành điệu và đổi bảng màu chỉ với 1 Xu Mây thôi nào!',
  },
  {
    id: 'pets',
    name: 'Ollie',
    roleTitle: 'Người chăm sóc thú cưng',
    buildingName: 'Cửa Hàng Thú Cưng',
    accentColor: '#56B48F',
    species: 'dog',
    furColor: '#E8BC7D',
    secondaryColor: '#FFF8EB',
    outfitColor: '#4BA482',
    apronColor: '#F6C953',
    hatKind: 'none',
    greeting:
      'Gâu gâu! Các bé thú cưng ở đây ngoan lắm. Nhận nuôi một người bạn đồng hành và vuốt ve bé mỗi ngày để tăng Vui vẻ nha!',
  },
  {
    id: 'creatures',
    name: 'Nova',
    roleTitle: 'Tiến sĩ Sinh Vật',
    buildingName: 'Cửa Hàng Sinh Vật',
    accentColor: '#36979B',
    species: 'frog',
    furColor: '#69C47D',
    secondaryColor: '#DCFAE0',
    outfitColor: '#2F888C',
    apronColor: '#FFFDF8',
    hatKind: 'glasses',
    greeting:
      'Ồ, nhà thám hiểm trẻ! Tôi đang nghiên cứu các quả trứng sinh vật kỳ diệu trên Đảo Mây. Mua trứng về bỏ vào lồng ấp để xem bé nào nở nhé!',
  },
];

export interface GroceryItemDef {
  id: string;
  name: string;
  category: 'ingredient' | 'seed' | 'material';
  desc: string;
  color: string;
}

export const GROCERY_CATALOG: GroceryItemDef[] = [
  { id: 'mat_wood', name: 'Gỗ Thông Mây', category: 'material', desc: 'Nguyên liệu chế tạo đồ gỗ & nhà cửa', color: '#B87A4B' },
  { id: 'mat_cloth', name: 'Vải Lanh Mềm', category: 'material', desc: 'Dùng may lều, buồm & đồ trang trí', color: '#E88DA8' },
  { id: 'ing_flour', name: 'Bột Mì Thơm', category: 'ingredient', desc: 'Nguyên liệu làm bánh & nấu ăn', color: '#F5E7C6' },
  { id: 'ing_apple', name: 'Táo Đỏ Tươi', category: 'ingredient', desc: 'Giòn ngọt, dùng nấu ăn hoặc bán', color: '#E64840' },
  { id: 'ing_honey', name: 'Mật Ong Rừng', category: 'ingredient', desc: 'Mật ngọt tự nhiên từ rừng hoa', color: '#F59E0B' },
  { id: 'seed_strawberry', name: 'Hạt Giống Dâu', category: 'seed', desc: 'Chuẩn bị trồng tại thung lũng trang trại', color: '#EC4899' },
  { id: 'seed_wheat', name: 'Hạt Lúa Mì', category: 'seed', desc: 'Giống cây lương thực dễ trồng', color: '#EAB308' },
];

export interface ForgeItemDef {
  id: string;
  name: string;
  kind: 'tool' | 'material';
  desc: string;
  color: string;
}

export const BLACKSMITH_CATALOG: ForgeItemDef[] = [
  { id: 'tool_pickaxe', name: 'Cuốc Đào Khoáng', kind: 'tool', desc: 'Khai thác quặng đá & pha lê trên đảo', color: '#64748B' },
  { id: 'tool_axe', name: 'Rìu Đốn Gỗ', kind: 'tool', desc: 'Thu hoạch gỗ thông xây dựng', color: '#A16207' },
  { id: 'tool_rod', name: 'Cần Câu Mây', kind: 'tool', desc: 'Câu cá ở suối và hồ nước xanh', color: '#0EA5E9' },
  { id: 'tool_net', name: 'Vợt Bắt Bọ', kind: 'tool', desc: 'Bắt bướm và bọ quý trong vườn hoa', color: '#10B981' },
  { id: 'mat_iron', name: 'Thỏi Sắt Rèn', kind: 'material', desc: 'Kim loại rèn tinh luyện cho bản vẽ', color: '#94A3B8' },
  { id: 'mat_crystal', name: 'Pha Lê Mây', kind: 'material', desc: 'Đá phát sáng dùng chế tạo đồ cao cấp', color: '#38BDF8' },
];

export interface BlueprintDef {
  id: string;
  name: string;
  productName: string;
  desc: string;
  recipe: { itemId: string; qty: number }[];
  color: string;
}

export const BLUEPRINT_CATALOG: BlueprintDef[] = [
  {
    id: 'bp_lantern',
    name: 'Bản vẽ Đèn Lồng Mây',
    productName: 'Đèn Lồng Đảo Mây',
    desc: 'Chiếc đèn ấm áp tỏa sáng ban đêm',
    recipe: [
      { itemId: 'mat_wood', qty: 1 },
      { itemId: 'mat_crystal', qty: 1 },
    ],
    color: '#FBBF24',
  },
  {
    id: 'bp_bench',
    name: 'Bản vẽ Ghế Công Viên',
    productName: 'Ghế Gỗ Sồi Xinh',
    desc: 'Ghế dài thư giãn đặt ở trang trại',
    recipe: [
      { itemId: 'mat_wood', qty: 2 },
      { itemId: 'mat_iron', qty: 1 },
    ],
    color: '#C2814B',
  },
  {
    id: 'bp_tent',
    name: 'Bản vẽ Lều Cắm Trại',
    productName: 'Lều Vải Cầu Vồng',
    desc: 'Lều nhỏ ấm cúng cho chuyến dã ngoại',
    recipe: [
      { itemId: 'mat_wood', qty: 1 },
      { itemId: 'mat_cloth', qty: 2 },
    ],
    color: '#F472B6',
  },
  {
    id: 'bp_boat',
    name: 'Bản vẽ Thuyền Buồm Nhỏ',
    productName: 'Mô Hình Thuyền Mây',
    desc: 'Thuyền gỗ căng buồm trắng muốt',
    recipe: [
      { itemId: 'mat_wood', qty: 2 },
      { itemId: 'mat_cloth', qty: 1 },
    ],
    color: '#38BDF8',
  },
];

export interface RestaurantMealDef {
  id: string;
  name: string;
  desc: string;
  energyGain: number;
  happinessGain: number;
  color: string;
  cookIngs: { itemId: string; qty: number }[];
}

export const RESTAURANT_MENU: RestaurantMealDef[] = [
  {
    id: 'meal_bread',
    name: 'Bánh Mì Bơ Sữa',
    desc: 'Nóng giòn thơm lừng bơ tươi',
    energyGain: 14,
    happinessGain: 6,
    color: '#E8A848',
    cookIngs: [{ itemId: 'ing_flour', qty: 1 }],
  },
  {
    id: 'meal_soup',
    name: 'Súp Nấm Đảo Mây',
    desc: 'Bồi bổ sức khỏe ngay lập tức',
    energyGain: 20,
    happinessGain: 8,
    color: '#D97746',
    cookIngs: [{ itemId: 'ing_apple', qty: 1 }],
  },
  {
    id: 'meal_tea',
    name: 'Trà Mật Ong Hoa Đào',
    desc: 'Thư giãn tinh thần, dịu nhẹ hương hoa',
    energyGain: 8,
    happinessGain: 16,
    color: '#F472B6',
    cookIngs: [{ itemId: 'ing_honey', qty: 1 }],
  },
  {
    id: 'meal_tart',
    name: 'Bánh Táo Mật Ong',
    desc: 'Món tráng miệng trứ danh của Coco',
    energyGain: 12,
    happinessGain: 20,
    color: '#EF4444',
    cookIngs: [
      { itemId: 'ing_apple', qty: 1 },
      { itemId: 'ing_honey', qty: 1 },
    ],
  },
];

export interface PetCatalogDef {
  id: string;
  name: string;
  speciesLabel: string;
  trait: string;
  color: string;
}

export const PET_CATALOG: PetCatalogDef[] = [
  { id: 'pet_corgi', name: 'Bơ', speciesLabel: 'Cún Corgi Mây', trait: 'Thích chạy quanh đài phun nước', color: '#E89E4C' },
  { id: 'pet_calico', name: 'Mochi', speciesLabel: 'Mèo Tam Thể', trait: 'Hay ngủ gật dưới nắng chiều', color: '#F4A261' },
  { id: 'pet_bunny', name: 'Bông', speciesLabel: 'Thỏ Bông Hồng', trait: 'Rất thích cà rốt và hoa cúc', color: '#F9A8D4' },
  { id: 'pet_duckling', name: 'Chíp', speciesLabel: 'Vịt Vàng Nhỏ', trait: 'Khoái bơi lội ven bờ suối', color: '#FACC15' },
  { id: 'pet_fox', name: 'Lửa Nhỏ', speciesLabel: 'Cáo Đuôi Xù', trait: 'Nhanh nhẹn, hay tìm đồ lấp lánh', color: '#EA580C' },
];

export interface EggTypeDef {
  id: string;
  eggName: string;
  creatureName: string;
  rarityLabel: string;
  eggColor: string;
  spotColor: string;
  creatureColor: string;
}

export const EGG_CATALOG: EggTypeDef[] = [
  {
    id: 'egg_turtle',
    eggName: 'Trứng Rùa Mây',
    creatureName: 'Bé Rùa Mai Ngọc',
    rarityLabel: 'Hiền hòa',
    eggColor: '#A7F3D0',
    spotColor: '#059669',
    creatureColor: '#34D399',
  },
  {
    id: 'egg_firefly',
    eggName: 'Trứng Đom Đóm Pha Lê',
    creatureName: 'Linh Thú Ánh Sao',
    rarityLabel: 'Lấp lánh',
    eggColor: '#BAE6FD',
    spotColor: '#0284C7',
    creatureColor: '#38BDF8',
  },
  {
    id: 'egg_fox',
    eggName: 'Trứng Cáo Lửa Mini',
    creatureName: 'Tiểu Hồ Ly Mây',
    rarityLabel: 'Quý hiếm',
    eggColor: '#FECDD3',
    spotColor: '#E11D48',
    creatureColor: '#FB7185',
  },
];

export interface IncubatorSlot {
  slotId: number;
  eggTypeId: string;
  progress: number; // 0..100
}

export interface TownPlayerState {
  xuMay: number;
  townName: string;
  lastDailyGiftDate: string | null;
  inventory: Record<string, number>;
  ownedBlueprints: string[];
  craftedProducts: Record<string, number>;
  ownedTools: string[];
  adoptedPets: string[];
  activePetId: string | null;
  incubatorSlots: IncubatorSlot[];
  hatchedCreatures: Record<string, number>;
  unlockedHats: string[];
  unlockedProps: string[];
}

const TOWN_STATE_KEY = 'daomay_town_state_v1';

export function getItemDisplayName(itemId: string): string {
  const g = GROCERY_CATALOG.find((i) => i.id === itemId);
  if (g) return g.name;
  const b = BLACKSMITH_CATALOG.find((i) => i.id === itemId);
  if (b) return b.name;
  return itemId;
}

export function getDefaultTownPlayerState(): TownPlayerState {
  return {
    xuMay: 20,
    townName: 'Thị Trấn Đảo Mây',
    lastDailyGiftDate: null,
    inventory: {
      mat_wood: 2,
      ing_flour: 1,
    },
    ownedBlueprints: [],
    craftedProducts: {},
    ownedTools: [],
    adoptedPets: [],
    activePetId: null,
    incubatorSlots: [],
    hatchedCreatures: {},
    unlockedHats: ['none', 'pot-hat', 'straw-hat', 'beret'],
    unlockedProps: ['none', 'wooden-stick', 'leaf-umbrella', 'explorer-pack'],
  };
}

export function loadTownPlayerState(): TownPlayerState {
  const def = getDefaultTownPlayerState();
  try {
    const raw = window.localStorage.getItem(TOWN_STATE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<TownPlayerState>;
    return {
      ...def,
      ...parsed,
      inventory: { ...def.inventory, ...(parsed.inventory ?? {}) },
      craftedProducts: { ...(parsed.craftedProducts ?? {}) },
      hatchedCreatures: { ...(parsed.hatchedCreatures ?? {}) },
      ownedBlueprints: Array.isArray(parsed.ownedBlueprints) ? parsed.ownedBlueprints : [],
      ownedTools: Array.isArray(parsed.ownedTools) ? parsed.ownedTools : [],
      adoptedPets: Array.isArray(parsed.adoptedPets) ? parsed.adoptedPets : [],
      incubatorSlots: Array.isArray(parsed.incubatorSlots) ? parsed.incubatorSlots : [],
      unlockedHats: Array.isArray(parsed.unlockedHats) ? parsed.unlockedHats : def.unlockedHats,
      unlockedProps: Array.isArray(parsed.unlockedProps) ? parsed.unlockedProps : def.unlockedProps,
    };
  } catch {
    return def;
  }
}

export function saveTownPlayerState(state: TownPlayerState) {
  try {
    window.localStorage.setItem(TOWN_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}
