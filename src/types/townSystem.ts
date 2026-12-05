import {
  BottomOption,
  MountOption,
  PropOption,
  SetOption,
  ShoesOption,
  TopOption,
} from '../types/character';
import { PlacedFurniture } from './furniture';
import { STARTER_PLACED_FURNITURE } from '../data/furnitureCatalog';
import {
  FISH_CATALOG,
  FishRarity,
  computeFishXuValue,
  getFishDef,
  normalizeFishId,
} from '../features/fishing/fishingCatalog';
import { BUG_CATALOG, BugRarity, computeBugXuValue, getBugDef } from '../features/bugs/bugCatalog';
import { SEA_CATALOG, SeaRarity, computeSeaXuValue, getSeaDef } from '../features/sea/seaCatalog';
import { MUSHROOM_CATALOG } from '../features/mushrooms/mushroomCatalog';
import { getMushroomSoupDef } from '../features/mushrooms/mushroomSoupCatalog';
import {
  EGG_ELIXIR_ITEM,
  OwnedEggProgress,
  createInitialOwnedEggProgress,
  syncCreatureProgress,
} from '../features/creatures/creatureCatalog';
import {
  ANIMAL_HUNGRY_TICK_RATE,
  ARTISAN_RECIPES,
  AnimalCareEntry,
  AnimalGroupKey,
  COOP_EGG_COOLDOWN_MS,
  COOP_MAX_EGGS,
  CROP_CATALOG,
  CookingSlotState,
  CropRecordEntry,
  FERTILIZER_SPEED_MULTIPLIER,
  FarmPlotState,
  HIVE_FORAGE_SECONDS,
  HIVE_MAX_HONEY,
  HIVE_NECTAR_PER_JAR,
  KITCHEN_RECIPES,
  MutatedCropEntry,
  NectarBushEntry,
  VALLEY_INGREDIENT_DEFS,
  computeMutatedCropXuValue,
  createInitialFarmPlots,
  getCropById,
  rollCropMutationVariant,
} from '../features/farming/farmingCatalog';
import {
  DAILY_QUEST_COUNT,
  DailyQuestEntry,
  generateDailyQuests,
  getLocalDateKey,
} from '../features/quests/dailyQuests';
import {
  MonkiOrderSlot,
  createInitialMonkiOrderSlots,
  ensureMonkiDailyState,
} from '../features/orders/monkiOrders';
import {
  BridgeStyleId,
  TerraformPathKind,
  isBridgeStyleId,
  isTerraformPathKind,
} from '../features/terraforming/terraformingCatalog';
import {
  VILLAGER_CATALOG,
  VillagerFriendshipEntry,
  getDefaultVillagerFriendship,
} from '../features/villagers/villagerCatalog';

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
    rotY: Math.atan2(14.5 - 5.6, -26.8 - -33.8),
    npcLocalX: 0.55,
    npcLocalZ: -0.95,
  },
  blacksmith: {
    id: 'blacksmith',
    x: 3.4,
    z: -27.2,
    rotY: Math.atan2(14.5 - 3.4, -26.8 - -27.2),
    npcLocalX: 0.65,
    npcLocalZ: -0.92,
  },
  restaurant: {
    id: 'restaurant',
    x: 4.8,
    z: -19.8,
    rotY: Math.atan2(11.6 - 4.8, -18.5 - -19.8),
    npcLocalX: 0.62,
    npcLocalZ: -1.14,
  },
  grocery: {
    id: 'grocery',
    x: 18.4,
    z: -15.4,
    rotY: Math.atan2(12.5 - 18.4, -24.5 - -15.4),
    npcLocalX: -0.45,
    npcLocalZ: -1.15,
  },
  accessories: {
    id: 'accessories',
    x: 24.0,
    z: -19.0,
    rotY: Math.atan2(15.0 - 24.0, -24.8 - -19.0),
    npcLocalX: -0.4,
    npcLocalZ: -1.14,
  },
  fashion: {
    id: 'fashion',
    x: 26.2,
    z: -24.8,
    rotY: Math.atan2(14.5 - 26.2, -26.8 - -24.8),
    npcLocalX: 0.6,
    npcLocalZ: -1.15,
  },
  pets: {
    id: 'pets',
    x: 25.6,
    z: -30.8,
    rotY: Math.atan2(14.5 - 25.6, -26.8 - -30.8),
    npcLocalX: -0.45,
    npcLocalZ: -1.15,
  },
  creatures: {
    id: 'creatures',
    x: 21.2,
    z: -36.2,
    rotY: Math.atan2(14.5 - 21.2, -26.8 - -36.2),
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
      'Chào mừng công dân Đảo Mây! Ta là Thị trưởng Barnaby. Bạn có thể đặt tên thị trấn và xem danh bạ 9 công trình tại đây.',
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
      'Meow! Tôi là Milo. Hãy mua bản vẽ nội thất Nhật một lần rồi dùng gỗ, đá, tre, măng & hóa thạch để chế tạo trang trí nhà nhé!',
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
      'Khà khà! Lò rèn luôn đỏ lửa! Mang gỗ, đá và quặng tới đây để chú Bruno rèn Rìu, Cuốc thật bền cho hành trình khám phá Đảo Mây nhé!',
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
      'Chào bạn nhỏ! Bếp của Coco thơm lừng bánh bơ và mì nóng hổi rồi đây. Ghé ăn một bữa thật ngon để hồi đầy Thể lực nhé!',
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
      'Quạc quạc! Cửa hàng của Pip có đủ nội thất xinh xắn và mục Thuốc đảo mây (Dung dịch Trứng sinh vật) cho bạn nhé!',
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
      'Xin chào! Lily vừa về Thú cưỡi Bánh xe patin cùng nhiều phụ kiện cầm tay & mũ xinh nè — mua xong thử lên người ngay luôn nhé!',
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
      'Bonjour! Ghé tiệm may của Chloe để chọn áo váy sành điệu và phối bảng màu theo phong cách riêng của bạn!',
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
      'Gâu gâu! Các bé thú cưng ở đây đáng yêu lắm. Bấm vào từng bé để xoay xem mô hình 3D thật trước khi nhận nuôi nhé!',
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

// ---------------------------------------------------------------------------
// TOOLS, DURABILITY & STACKING (Max 99 per tool stack)
// ---------------------------------------------------------------------------
export type ToolCategory =
  | 'axe'
  | 'pickaxe'
  | 'fishing_rod'
  | 'bug_net'
  | 'tongs'
  | 'hoe';

export type ToolId =
  | 'tool_axe_wood'
  | 'tool_pick_wood'
  | 'tool_axe_stone'
  | 'tool_pick_stone'
  | 'tool_axe_iron'
  | 'tool_pick_iron'
  | 'tool_axe_gold'
  | 'tool_pick_gold'
  | 'tool_rod_wood'
  | 'tool_net_wood'
  | 'tool_tongs_wood'
  | 'tool_hoe_wood'
  | 'tool_hoe_stone'
  | 'tool_hoe_iron'
  | 'tool_hoe_gold';

export const MAX_TOOL_STACK = 99;
export const MAX_WILD_FRUIT_STACK = 99;
export const TOOL_REPAIR_COST = { wood: 2, stone: 2 } as const;
export const PET_FOOD_PACK = { qty: 3, priceXu: 6 } as const;

export const TOP_PRICES: Record<TopOption, number> = {
  'explorer-vest': 0,
  'cozy-sweater': 220,
  'garden-overalls': 320,
  'forest-hoodie': 440,
};

export const BOTTOM_PRICES: Record<BottomOption, number> = {
  'adventure-shorts': 0,
  'comfy-pants': 190,
  'pleated-skirt': 280,
};

export const HAT_PRICES: Record<string, number> = {
  none: 0,
  'pot-hat': 160,
  'straw-hat': 220,
  beret: 300,
};

export const PROP_PRICES: Record<PropOption, number> = {
  none: 0,
  'wooden-stick': 140,
  'leaf-umbrella': 220,
  'explorer-pack': 360,
  'pastel-parasol': 420,
  'star-lantern': 580,
};

export const MOUNT_PRICES: Record<MountOption, number> = {
  none: 0,
  'roller-skates': 1250,
  'dragon-poke': 0,
};

export const SET_PRICES: Record<SetOption, number> = {
  none: 0,
  'office-female': 380,
  'office-male': 380,
};

export const SHOES_PRICES: Record<ShoesOption, number> = {
  none: 0,
  'office-female': 220,
  'office-male': 220,
};

export interface ToolDef {
  id: ToolId;
  name: string;
  shortName: string;
  category: ToolCategory;
  tier: 'wood' | 'stone' | 'iron' | 'gold';
  maxDurability: number;
  craftable?: boolean;
  recipe: { itemId: string; qty: number }[];
  color: string;
}

export const TOOL_CATALOG: ToolDef[] = [
  {
    id: 'tool_axe_wood',
    name: 'Rìu Gỗ',
    shortName: 'Rìu gỗ',
    category: 'axe',
    tier: 'wood',
    maxDurability: 18,
    recipe: [{ itemId: 'mat_wood', qty: 4 }],
    color: '#B87A4B',
  },
  {
    id: 'tool_pick_wood',
    name: 'Cuốc Gỗ',
    shortName: 'Cuốc gỗ',
    category: 'pickaxe',
    tier: 'wood',
    maxDurability: 18,
    recipe: [{ itemId: 'mat_wood', qty: 4 }],
    color: '#A76E44',
  },
  {
    id: 'tool_axe_stone',
    name: 'Rìu Đá',
    shortName: 'Rìu đá',
    category: 'axe',
    tier: 'stone',
    maxDurability: 40,
    recipe: [
      { itemId: 'mat_stone', qty: 5 },
      { itemId: 'mat_wood', qty: 3 },
    ],
    color: '#64748B',
  },
  {
    id: 'tool_pick_stone',
    name: 'Cuốc Đá',
    shortName: 'Cuốc đá',
    category: 'pickaxe',
    tier: 'stone',
    maxDurability: 40,
    recipe: [
      { itemId: 'mat_stone', qty: 5 },
      { itemId: 'mat_wood', qty: 3 },
    ],
    color: '#475569',
  },
  {
    id: 'tool_axe_iron',
    name: 'Rìu Sắt',
    shortName: 'Rìu sắt',
    category: 'axe',
    tier: 'iron',
    maxDurability: 75,
    recipe: [
      { itemId: 'ore_iron', qty: 5 },
      { itemId: 'mat_wood', qty: 3 },
    ],
    color: '#94A3B8',
  },
  {
    id: 'tool_pick_iron',
    name: 'Cuốc Sắt',
    shortName: 'Cuốc sắt',
    category: 'pickaxe',
    tier: 'iron',
    maxDurability: 75,
    recipe: [
      { itemId: 'ore_iron', qty: 5 },
      { itemId: 'mat_wood', qty: 3 },
    ],
    color: '#64748B',
  },
  {
    id: 'tool_axe_gold',
    name: 'Rìu Vàng',
    shortName: 'Rìu vàng',
    category: 'axe',
    tier: 'gold',
    maxDurability: 125,
    recipe: [
      { itemId: 'ore_gold', qty: 4 },
      { itemId: 'ore_iron', qty: 2 },
      { itemId: 'mat_wood', qty: 2 },
    ],
    color: '#EAB308',
  },
  {
    id: 'tool_pick_gold',
    name: 'Cuốc Vàng',
    shortName: 'Cuốc vàng',
    category: 'pickaxe',
    tier: 'gold',
    maxDurability: 125,
    recipe: [
      { itemId: 'ore_gold', qty: 4 },
      { itemId: 'ore_iron', qty: 2 },
      { itemId: 'mat_wood', qty: 2 },
    ],
    color: '#CA8A04',
  },
  {
    id: 'tool_rod_wood',
    name: 'Cần Câu Gỗ',
    shortName: 'Cần câu gỗ',
    category: 'fishing_rod',
    tier: 'wood',
    maxDurability: 25,
    craftable: false,
    recipe: [{ itemId: 'mat_wood', qty: 4 }],
    color: '#C68B56',
  },
  {
    id: 'tool_net_wood',
    name: 'Vợt Bắt Bọ',
    shortName: 'Vợt bắt bọ',
    category: 'bug_net',
    tier: 'wood',
    maxDurability: 25,
    craftable: false,
    recipe: [
      { itemId: 'mat_wood', qty: 3 },
      { itemId: 'ing_wool', qty: 1 },
    ],
    color: '#D99B62',
  },
  {
    id: 'tool_tongs_wood',
    name: 'Kẹp Bắt Hải Sản',
    shortName: 'Kẹp biển',
    category: 'tongs',
    tier: 'wood',
    maxDurability: 25,
    craftable: false,
    recipe: [
      { itemId: 'mat_wood', qty: 3 },
      { itemId: 'mat_stone', qty: 2 },
    ],
    color: '#F59E0B',
  },
  {
    id: 'tool_hoe_wood',
    name: 'Cuốc Làm Vườn (Gỗ)',
    shortName: 'Cuốc vườn gỗ',
    category: 'hoe',
    tier: 'wood',
    maxDurability: 48,
    recipe: [{ itemId: 'mat_wood', qty: 4 }],
    color: '#B87B49',
  },
  {
    id: 'tool_hoe_stone',
    name: 'Cuốc Làm Vườn (Đá)',
    shortName: 'Cuốc vườn đá',
    category: 'hoe',
    tier: 'stone',
    maxDurability: 144,
    recipe: [
      { itemId: 'mat_stone', qty: 5 },
      { itemId: 'mat_wood', qty: 3 },
    ],
    color: '#64748B',
  },
  {
    id: 'tool_hoe_iron',
    name: 'Cuốc Làm Vườn (Sắt)',
    shortName: 'Cuốc vườn sắt',
    category: 'hoe',
    tier: 'iron',
    maxDurability: 240,
    recipe: [
      { itemId: 'ore_iron', qty: 5 },
      { itemId: 'mat_wood', qty: 3 },
    ],
    color: '#94A3B8',
  },
  {
    id: 'tool_hoe_gold',
    name: 'Cuốc Làm Vườn (Vàng)',
    shortName: 'Cuốc vườn vàng',
    category: 'hoe',
    tier: 'gold',
    maxDurability: 380,
    recipe: [
      { itemId: 'ore_gold', qty: 4 },
      { itemId: 'ore_iron', qty: 2 },
      { itemId: 'mat_wood', qty: 2 },
    ],
    color: '#EAB308',
  },
];

export function isAxeTool(toolId: ToolId | string | null | undefined): boolean {
  return (
    toolId === 'tool_axe_wood' ||
    toolId === 'tool_axe_stone' ||
    toolId === 'tool_axe_iron' ||
    toolId === 'tool_axe_gold'
  );
}

export function isPickaxeTool(toolId: ToolId | string | null | undefined): boolean {
  return (
    toolId === 'tool_pick_wood' ||
    toolId === 'tool_pick_stone' ||
    toolId === 'tool_pick_iron' ||
    toolId === 'tool_pick_gold'
  );
}

export function isHoeTool(toolId: ToolId | string | null | undefined): boolean {
  return (
    toolId === 'tool_hoe_wood' ||
    toolId === 'tool_hoe_stone' ||
    toolId === 'tool_hoe_iron' ||
    toolId === 'tool_hoe_gold'
  );
}

export function getToolDef(toolId: ToolId): ToolDef {
  return TOOL_CATALOG.find((t) => t.id === toolId) ?? TOOL_CATALOG[0];
}

export function isRepairableTool(toolId: ToolId): boolean {
  return (
    toolId === 'tool_rod_wood' ||
    toolId === 'tool_net_wood' ||
    toolId === 'tool_tongs_wood'
  );
}

export interface ToolStackEntry {
  count: number; // 1..99
  currentDurability: number; // 0..maxDurability (0 = broken, repairable for rod & net)
}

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
  { id: 'ing_apple', name: 'Táo Đỏ Tươi', category: 'ingredient', desc: 'Giòn ngọt, ăn hồi sức hoặc nấu ăn (tối đa x99)', color: '#E64840' },
  { id: 'ing_berry', name: 'Quả Mọng Rừng', category: 'ingredient', desc: 'Quả mọng tím ngọt thanh, ăn hồi sức hoặc nấu ăn (tối đa x99)', color: '#6366F1' },
  { id: 'ing_coconut', name: 'Dừa Tươi Đảo Hô', category: 'ingredient', desc: 'Dừa tươi mát lành hái trên Đảo San Hô, ăn hồi sức hoặc làm món dừa (tối đa x99)', color: '#84CC16' },
  { id: 'ing_honey', name: 'Mật Ong Rừng', category: 'ingredient', desc: 'Mật ngọt tự nhiên từ rừng hoa', color: '#F59E0B' },
  { id: 'seed_strawberry', name: 'Hạt Giống Dâu', category: 'seed', desc: 'Chuẩn bị trồng tại thung lũng trang trại', color: '#EC4899' },
  { id: 'seed_wheat', name: 'Hạt Lúa Mì', category: 'seed', desc: 'Giống cây lương thực dễ trồng', color: '#EAB308' },
];

export interface ForgeItemDef {
  id: string;
  name: string;
  kind: 'tool' | 'material';
  priceXu: number;
  deferred?: boolean;
  desc: string;
  color: string;
}

export const BLACKSMITH_CATALOG: ForgeItemDef[] = [
  { id: 'mat_stone', name: 'Đá Khoáng', kind: 'material', priceXu: 15, desc: 'Đá cứng đào từ tảng đá ngoài đảo & trong hang', color: '#7D8590' },
  { id: 'ore_iron', name: 'Quặng Sắt', kind: 'material', priceXu: 42, desc: 'Quặng sắt đào từ đá hang động để rèn dụng cụ Sắt', color: '#94A3B8' },
  { id: 'ore_gold', name: 'Quặng Vàng', kind: 'material', priceXu: 95, desc: 'Quặng vàng lấp lánh đào bằng Cuốc Sắt trở lên', color: '#FACC15' },
  { id: 'mat_diamond', name: 'Kim Cương', kind: 'material', priceXu: 0, deferred: true, desc: 'Đá quý hiếm trong hang động (tạm gác — bản cập nhật sau)', color: '#38BDF8' },
  { id: 'mat_fossil_shell', name: 'Vỏ Ốc Hóa Thạch', kind: 'material', priceXu: 0, deferred: true, desc: 'Cổ vật vỏ ốc hóa thạch đào trong hang động (dùng mua Trứng Sinh Vật)', color: '#D6C3A5' },
  { id: 'mat_fossil_clam', name: 'Vỏ Sò Hóa Thạch', kind: 'material', priceXu: 0, deferred: true, desc: 'Cổ vật vỏ sò hóa thạch đào trong hang động (dùng mua Trứng Sinh Vật)', color: '#E8D5B7' },
  { id: 'mat_iron', name: 'Thỏi Sắt Rèn', kind: 'material', priceXu: 0, deferred: true, desc: 'Kim loại rèn tinh luyện cho bản vẽ Milo (bản sau)', color: '#94A3B8' },
  { id: 'mat_crystal', name: 'Pha Lê Mây', kind: 'material', priceXu: 0, deferred: true, desc: 'Đá phát sáng cho bản vẽ cao cấp (bản sau)', color: '#38BDF8' },
];

export interface BlueprintDef {
  id: string;
  furnitureId: string;
  name: string;
  productName: string;
  priceXu: number;
  desc: string;
  recipe: { itemId: string; qty: number }[];
  color: string;
}

export const BLUEPRINT_CATALOG: BlueprintDef[] = [
  {
    id: 'bp_jp_chabudai',
    furnitureId: 'jp_chabudai_tatami',
    name: 'Bản Vẽ: Bàn Trà Chabudai & Tatami',
    productName: 'Bộ Bàn Trà Chabudai & Tatami',
    priceXu: 120,
    desc: 'Chiếu cói Tatami, bàn trà thấp Chabudai & bộ ấm chén matcha phong cách Nhật để trang trí trong nhà.',
    recipe: [
      { itemId: 'mat_bamboo', qty: 4 },
      { itemId: 'mat_wood', qty: 6 },
      { itemId: 'mat_stone', qty: 3 },
      { itemId: 'mat_fossil_shell', qty: 1 },
    ],
    color: '#9EB87E',
  },
  {
    id: 'bp_jp_hinoki_onsen',
    furnitureId: 'jp_hinoki_shoji_onsen',
    name: 'Bản Vẽ: Bồn Gỗ Hinoki & Bình Phong Shoji',
    productName: 'Bồn Gỗ Hinoki & Bình Phong Shoji',
    priceXu: 180,
    desc: 'Bồn tắm gỗ Hinoki thơm ngát, bình phong giấy Shoji & đèn đá sân vườn thu nhỏ đặt trong nhà.',
    recipe: [
      { itemId: 'mat_bamboo', qty: 5 },
      { itemId: 'mat_bamboo_shoot', qty: 3 },
      { itemId: 'mat_wood', qty: 6 },
      { itemId: 'mat_stone', qty: 4 },
      { itemId: 'mat_fossil_clam', qty: 1 },
    ],
    color: '#DEB27A',
  },
];

export interface RestaurantMealDef {
  id: string;
  name: string;
  desc: string;
  priceXu: number;
  energyGain: number;
  happinessGain: number;
  color: string;
}

export const RESTAURANT_MENU: RestaurantMealDef[] = [
  {
    id: 'meal_cloud_croissant',
    name: 'Bánh Sừng Bò Mây',
    desc: 'Vỏ ngàn lớp bơ thơm nóng hổi vừa ra lò (ăn cầm tay)',
    priceXu: 18,
    energyGain: 18,
    happinessGain: 8,
    color: '#F59E0B',
  },
  {
    id: 'meal_matcha_float',
    name: 'Trà Matcha Kem Mây',
    desc: 'Trà xanh mát lạnh phủ kem tuyết béo ngậy giải nhiệt',
    priceXu: 22,
    energyGain: 20,
    happinessGain: 12,
    color: '#22C55E',
  },
  {
    id: 'meal_berry_waffle',
    name: 'Waffle Hoa Quả Mật Ong',
    desc: 'Bánh tổ ong giòn tan rưới mật vàng & quả mọng tươi',
    priceXu: 26,
    energyGain: 24,
    happinessGain: 14,
    color: '#EC4899',
  },
  {
    id: 'meal_mushroom_ramen',
    name: 'Mì Ramen Nấm Rừng',
    desc: 'Tô mì nóng nghi ngút khói, hồi phục Thể lực cực nhanh',
    priceXu: 32,
    energyGain: 28,
    happinessGain: 10,
    color: '#EA580C',
  },
];

export function getRestaurantMealById(
  mealId: string,
): RestaurantMealDef | undefined {
  return RESTAURANT_MENU.find((m) => m.id === mealId);
}

export type PetCategory = 'ground' | 'flying';

export interface PetCatalogDef {
  id: string;
  name: string;
  speciesLabel: string;
  category: PetCategory;
  priceXu: number;
  trait: string;
  color: string;
}

export const PET_CATALOG: PetCatalogDef[] = [
  {
    id: 'pet_mouse',
    name: 'Chuột Bé',
    speciesLabel: 'Chuột Trắng',
    category: 'ground',
    priceXu: 0,
    trait: 'Trắng muốt dễ thương, chạy lon ton bên bạn',
    color: '#F8FAFC',
  },
  {
    id: 'pet_chip',
    name: 'Chuột Bé Chíp',
    speciesLabel: 'Chuột Vàng Nắng',
    category: 'ground',
    priceXu: 280,
    trait: 'Lông vàng rực rỡ đáng yêu như nắng mai',
    color: '#FACC15',
  },
  {
    id: 'pet_banana_monkey',
    name: 'Khỉ Chuối',
    speciesLabel: 'Khỉ Con Ăn Chuối',
    category: 'ground',
    priceXu: 480,
    trait: 'Chú khỉ lém lỉnh ôm chuối vàng, hay ngồi gặm ngon lành khi đứng yên',
    color: '#9A5B32',
  },
  {
    id: 'pet_duck_family',
    name: 'Đàn Vịt Lon Ton',
    speciesLabel: 'Vịt Mẹ & 4 Vịt Con',
    category: 'ground',
    priceXu: 680,
    trait: 'Vịt mẹ dẫn 4 chú vịt con vàng ươm đi thành hàng nối đuôi cực cưng',
    color: '#FFFBEB',
  },
  {
    id: 'pet_fly_starling',
    name: 'Chim Sáo Mây',
    speciesLabel: 'Chim Sáo Xanh',
    category: 'flying',
    priceXu: 280,
    trait: 'Chú chim sáo lông xanh biếc lượn quanh vai bạn và hót líu lo',
    color: '#60A5FA',
  },
  {
    id: 'pet_fly_owl',
    name: 'Cú Nhỏ Đeo Kính',
    speciesLabel: 'Cú Trí Thức',
    category: 'flying',
    priceXu: 420,
    trait: 'Chú cú tròn xoe đeo kính gọng vàng, vỗ cánh điềm tĩnh bên cạnh',
    color: '#D6B48A',
  },
  {
    id: 'pet_fly_butterfly',
    name: 'Bướm Tinh Linh',
    speciesLabel: 'Bướm Tiên Đảo Mây',
    category: 'flying',
    priceXu: 480,
    trait: 'Đôi cánh bướm tiên lấp lánh ánh ngọc trai và bụi sao vàng bay lượn yêu kiều',
    color: '#F472B6',
  },
  {
    id: 'pet_fly_firefly_dragon',
    name: 'Rồng Đom Đóm',
    speciesLabel: 'Rồng Tí Hon Phát Sáng',
    category: 'flying',
    priceXu: 650,
    trait: 'Rồng nhỏ vảy ngọc có gai lưng, cánh gân phát sáng và đuôi lồng đèn đom đóm lung linh',
    color: '#34D399',
  },
  {
    id: 'pet_fly_hat_bee',
    name: 'Ong Béo Đội Mũ',
    speciesLabel: 'Ong Mật Đội Mũ Rơm',
    category: 'flying',
    priceXu: 360,
    trait: 'Bé ong mũm mĩm đội chiếc mũ rơm vàng vo ve đáng yêu khắp đảo',
    color: '#FBBF24',
  },
];

export interface CaughtFishEntry {
  uid: string;
  fishId: string;
  name: string;
  rarity: FishRarity;
  weightKg: number;
  xuValue: number;
  caughtAt: number;
}

export interface CaughtBugEntry {
  uid: string;
  bugId: string;
  name: string;
  rarity: BugRarity;
  weightKg: number;
  xuValue: number;
  caughtAt: number;
}

export interface CaughtSeaEntry {
  uid: string;
  seaId: string;
  name: string;
  rarity: SeaRarity;
  weightKg: number;
  xuValue: number;
  caughtAt: number;
}

export interface TownPlayerState {
  xuMay: number;
  townName: string;
  lastDailyGiftDate: string | null;
  inventory: Record<string, number>;
  ownedBlueprints: string[];
  craftedProducts: Record<string, number>;
  dishInventory: Record<string, number>;
  ownedTools: string[];
  toolStacks: Partial<Record<ToolId, ToolStackEntry>>;
  equippedToolId: ToolId | null;
  gatherGuideDismissed: boolean;
  adoptedPets: string[];
  activePetId: string | null;
  starterMouseGranted?: boolean;
  starterFishingBugToolsGranted?: boolean;
  valleyStarterSeedsGranted?: boolean;
  valleyStage2SeedsGranted?: boolean;
  valleyEconomyRebalanceGranted?: boolean;
  farmPlots: Record<string, FarmPlotState>;
  farmTickAt: number;
  cowMilkReadyAt: number;
  coopEggReadyAt: number;
  coopEggCount: number;
  sheepWoolReadyAt: number;
  hiveHoneyReadyAt: number;
  animalCare: Record<AnimalGroupKey, AnimalCareEntry>;
  kitchenSlots: CookingSlotState[];
  artisanSlots: CookingSlotState[];
  feedMillSlots: CookingSlotState[];
  cropRecords: Record<string, CropRecordEntry>;
  mutatedCropBasket: MutatedCropEntry[];
  fishBasket: CaughtFishEntry[];
  bugBasket: CaughtBugEntry[];
  seaBasket: CaughtSeaEntry[];
  fishRecords: Record<string, number>;
  bugRecords: Record<string, number>;
  seaRecords: Record<string, number>;
  mushroomRecords: Record<string, number>;
  fishCatchCounts: Record<string, number>;
  bugCatchCounts: Record<string, number>;
  seaCatchCounts: Record<string, number>;
  mushroomCounts: Record<string, number>;
  nectarBushes: NectarBushEntry[];
  hiveStoredHoney: number;
  hiveNectarBuffer: number;
  hiveCycleElapsedSec: number;
  energy: number;
  happiness: number;
  hatchedCreatures: Record<string, number>;
  ownedEggs: Record<string, OwnedEggProgress>;
  activeEggPet: { id: string; stage: 0 | 1 | 2 } | null;
  unlockedTops: TopOption[];
  unlockedBottoms: BottomOption[];
  unlockedSets: SetOption[];
  unlockedShoes: ShoesOption[];
  unlockedHats: string[];
  unlockedProps: PropOption[];
  unlockedMounts: MountOption[];
  redeemedCodes?: string[];
  wardrobeShopMigrationV1?: boolean;
  critterBookZeroMigrationV1?: boolean;
  starterEncyclopediaX1V2?: boolean;
  economyUpdateV2Migrated?: boolean;
  economyUpdateV3Migrated?: boolean;
  dailyQuestDate: string;
  dailyQuests: DailyQuestEntry[];
  dailyQuestBonusClaimed: boolean;
  monkiOrders: MonkiOrderSlot[];
  monkiDailyDate: string;
  monkiDailyCount: number;
  monkiClaimedMilestones: number[];
  furnitureInventory: Record<string, number>;
  placedFurniture: PlacedFurniture[];
  houseLightsOn: boolean;
  openDoors: Record<string, boolean>;
  lampStates: Record<string, boolean>;
  valleyTerraformTiles: Record<string, TerraformPathKind>;
  valleyBridgeStyle: BridgeStyleId;
  villagerFriendships: Record<string, VillagerFriendshipEntry>;
}

const TOWN_STATE_KEY = 'daomay_town_state_v1';

export function getItemDisplayName(itemId: string): string {
  if (itemId === 'item_pet_food') return 'Bánh Thưởng Pet';
  if (itemId === 'mat_bamboo') return 'Tre Xanh';
  if (itemId === 'mat_bamboo_shoot') return 'Măng Tươi';
  if (itemId === EGG_ELIXIR_ITEM.id) return EGG_ELIXIR_ITEM.name;
  const tool = TOOL_CATALOG.find((t) => t.id === itemId);
  if (tool) return tool.name;
  const fish = FISH_CATALOG.find((f) => f.id === itemId);
  if (fish) return fish.name;
  const bug = BUG_CATALOG.find((b) => b.id === itemId);
  if (bug) return bug.name;
  const sea = SEA_CATALOG.find((s) => s.id === itemId);
  if (sea) return sea.name;
  const shroom = MUSHROOM_CATALOG.find((m) => m.id === itemId);
  if (shroom) return shroom.name;
  const g = GROCERY_CATALOG.find((i) => i.id === itemId);
  if (g) return g.name;
  const b = BLACKSMITH_CATALOG.find((i) => i.id === itemId);
  if (b) return b.name;
  const vf = VALLEY_INGREDIENT_DEFS.find((v) => v.id === itemId);
  if (vf) return vf.name;
  const art = ARTISAN_RECIPES.find((a) => a.id === itemId);
  if (art) return art.name;
  const dish = KITCHEN_RECIPES.find((r) => r.id === itemId);
  if (dish) return dish.name;
  const soup = getMushroomSoupDef(itemId);
  if (soup) return soup.name;
  const meal = RESTAURANT_MENU.find((m) => m.id === mealIdOrItem(itemId));
  if (meal) return meal.name;
  return itemId;
}

function mealIdOrItem(id: string): string {
  return id;
}

export function getDefaultToolStacks(): Partial<Record<ToolId, ToolStackEntry>> {
  return {
    tool_axe_wood: { count: 1, currentDurability: 18 },
    tool_pick_wood: { count: 1, currentDurability: 18 },
    tool_rod_wood: { count: 1, currentDurability: 25 },
    tool_net_wood: { count: 1, currentDurability: 25 },
    tool_tongs_wood: { count: 1, currentDurability: 25 },
    tool_hoe_wood: { count: 1, currentDurability: 48 },
  };
}

export function getDefaultFishRecords(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const f of FISH_CATALOG) {
    out[f.id] = Math.round(((f.minWeightKg + f.maxWeightKg) * 0.5) * 100) / 100;
  }
  return out;
}

export function getDefaultBugRecords(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const b of BUG_CATALOG) {
    out[b.id] = Math.round(((b.minWeightKg + b.maxWeightKg) * 0.5) * 100) / 100;
  }
  return out;
}

export function getDefaultFishCatchCounts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const f of FISH_CATALOG) out[f.id] = 1;
  return out;
}

export function getDefaultBugCatchCounts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const b of BUG_CATALOG) out[b.id] = 1;
  return out;
}

export function getDefaultMushroomRecords(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of MUSHROOM_CATALOG) out[m.id] = 1;
  return out;
}

export function getDefaultMushroomCounts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of MUSHROOM_CATALOG) out[m.id] = 1;
  return out;
}

export function getDefaultCropRecords(): Record<string, CropRecordEntry> {
  const records: Record<string, CropRecordEntry> = {};
  for (const c of CROP_CATALOG) {
    records[c.id] = {
      maxKg: c.minWeightKg,
      count: 0,
      hasGiant: false,
      hasGold: false,
      hasRainbow: false,
    };
  }
  return records;
}

export function getDefaultAnimalCare(): Record<AnimalGroupKey, AnimalCareEntry> {
  return {
    cow: { fed: true, sick: false },
    coop: { fed: true, sick: false },
    sheep: { fed: true, sick: false },
  };
}

export function getDefaultTownPlayerState(): TownPlayerState {
  const now = Date.now();
  return {
    xuMay: 25,
    townName: 'Thị Trấn Đảo Mây',
    lastDailyGiftDate: null,
    inventory: {
      mat_wood: 4,
      mat_stone: 3,
      ing_flour: 2,
      seed_strawberry: 3,
      seed_carrot: 3,
      seed_tomato: 2,
      seed_tulip_red: 2,
      seed_tulip_white: 2,
      item_fertilizer: 2,
      item_animal_feed: 3,
      item_animal_med: 1,
    },
    ownedBlueprints: [],
    craftedProducts: {},
    dishInventory: {},
    ownedTools: [],
    toolStacks: getDefaultToolStacks(),
    equippedToolId: null,
    gatherGuideDismissed: false,
    adoptedPets: ['pet_mouse'],
    activePetId: 'pet_mouse',
    starterMouseGranted: true,
    starterFishingBugToolsGranted: true,
    valleyStarterSeedsGranted: true,
    valleyStage2SeedsGranted: true,
    valleyEconomyRebalanceGranted: true,
    farmPlots: createInitialFarmPlots(),
    farmTickAt: now,
    cowMilkReadyAt: now,
    coopEggReadyAt: now,
    coopEggCount: 2,
    sheepWoolReadyAt: now,
    hiveHoneyReadyAt: now,
    animalCare: getDefaultAnimalCare(),
    kitchenSlots: [],
    artisanSlots: [],
    feedMillSlots: [],
    cropRecords: getDefaultCropRecords(),
    mutatedCropBasket: [],
    fishBasket: [],
    bugBasket: [],
    seaBasket: [],
    fishRecords: getDefaultFishRecords(),
    bugRecords: getDefaultBugRecords(),
    seaRecords: {},
    mushroomRecords: getDefaultMushroomRecords(),
    fishCatchCounts: getDefaultFishCatchCounts(),
    bugCatchCounts: getDefaultBugCatchCounts(),
    seaCatchCounts: {},
    mushroomCounts: getDefaultMushroomCounts(),
    nectarBushes: [],
    hiveStoredHoney: 0,
    hiveNectarBuffer: 0,
    hiveCycleElapsedSec: 0,
    energy: 88,
    happiness: 92,
    hatchedCreatures: {},
    ownedEggs: {},
    activeEggPet: null,
    unlockedTops: ['explorer-vest'],
    unlockedBottoms: ['adventure-shorts'],
    unlockedSets: ['none'],
    unlockedShoes: ['none'],
    unlockedHats: ['none'],
    unlockedProps: ['none'],
    unlockedMounts: ['none'],
    redeemedCodes: [],
    wardrobeShopMigrationV1: true,
    critterBookZeroMigrationV1: true,
    starterEncyclopediaX1V2: true,
    economyUpdateV2Migrated: true,
    economyUpdateV3Migrated: true,
    dailyQuestDate: getLocalDateKey(now),
    dailyQuests: generateDailyQuests(getLocalDateKey(now)),
    dailyQuestBonusClaimed: false,
    monkiOrders: createInitialMonkiOrderSlots(),
    monkiDailyDate: getLocalDateKey(now),
    monkiDailyCount: 0,
    monkiClaimedMilestones: [],
    furnitureInventory: {},
    placedFurniture: STARTER_PLACED_FURNITURE.map((f) => ({ ...f })),
    houseLightsOn: true,
    openDoors: {},
    lampStates: {},
    valleyTerraformTiles: {},
    valleyBridgeStyle: 'classic',
    villagerFriendships: Object.fromEntries(
      VILLAGER_CATALOG.map((v) => [v.id, getDefaultVillagerFriendship()]),
    ),
  };
}

export function applyOfflineFarmProgression(
  state: TownPlayerState,
  now: number,
): TownPlayerState {
  const deltaSec = Math.max(0, Math.min(86400, (now - state.farmTickAt) / 1000));
  if (deltaSec < 1) {
    return { ...state, farmTickAt: now };
  }

  let plotsChanged = false;
  const nextPlots: Record<string, FarmPlotState> = { ...state.farmPlots };
  for (const [id, plot] of Object.entries(nextPlots)) {
    if (plot.stage === 'planted' && plot.cropId) {
      const crop = getCropById(plot.cropId);
      if (!crop) continue;
      const rate =
        (plot.watered ? crop.waterSpeedMultiplier : 1.0) *
        (plot.fertilized ? FERTILIZER_SPEED_MULTIPLIER : 1.0);
      const nextElapsed = plot.elapsedSec + deltaSec * rate;
      plotsChanged = true;
      if (nextElapsed >= crop.growSeconds) {
        nextPlots[id] = {
          ...plot,
          stage: 'ready',
          elapsedSec: crop.growSeconds,
          mutation: rollCropMutationVariant(crop, Boolean(plot.fertilized)),
        };
      } else {
        nextPlots[id] = { ...plot, elapsedSec: nextElapsed };
      }
    }
  }

  const deltaMs = deltaSec * 1000;

  const cowCare = state.animalCare?.cow ?? { fed: true, sick: false };
  let nextCowReadyAt = state.cowMilkReadyAt;
  if (state.cowMilkReadyAt > state.farmTickAt) {
    const remMs = state.cowMilkReadyAt - state.farmTickAt;
    if (cowCare.sick) {
      nextCowReadyAt = now + remMs;
    } else if (!cowCare.fed) {
      nextCowReadyAt = now + Math.max(0, remMs - deltaMs * ANIMAL_HUNGRY_TICK_RATE);
    }
  }

  const sheepCare = state.animalCare?.sheep ?? { fed: true, sick: false };
  let nextSheepReadyAt = state.sheepWoolReadyAt;
  if (state.sheepWoolReadyAt > state.farmTickAt) {
    const remMs = state.sheepWoolReadyAt - state.farmTickAt;
    if (sheepCare.sick) {
      nextSheepReadyAt = now + remMs;
    } else if (!sheepCare.fed) {
      nextSheepReadyAt = now + Math.max(0, remMs - deltaMs * ANIMAL_HUNGRY_TICK_RATE);
    }
  }

  let nextCoopCount = state.coopEggCount;
  let nextCoopReadyAt = state.coopEggReadyAt;
  const coopCare = state.animalCare?.coop ?? { fed: true, sick: false };
  if (coopCare.sick) {
    if (nextCoopReadyAt > state.farmTickAt) {
      nextCoopReadyAt = now + (nextCoopReadyAt - state.farmTickAt);
    }
  } else if (nextCoopCount < COOP_MAX_EGGS) {
    const rate = coopCare.fed ? 1 : ANIMAL_HUNGRY_TICK_RATE;
    const effCooldownMs = COOP_EGG_COOLDOWN_MS / rate;
    while (now >= nextCoopReadyAt && nextCoopCount < COOP_MAX_EGGS) {
      nextCoopCount += 1;
      nextCoopReadyAt += effCooldownMs;
    }
  }

  const nextBushes = state.nectarBushes.map((b) => ({ ...b }));
  let nextStoredHoney = state.hiveStoredHoney;
  let nextNectarBuffer = state.hiveNectarBuffer;
  let nextCycleSec = state.hiveCycleElapsedSec;

  if (nextStoredHoney < HIVE_MAX_HONEY && nextBushes.some((b) => b.nectarLeft > 0)) {
    let rem = nextCycleSec + deltaSec;
    while (rem >= HIVE_FORAGE_SECONDS && nextStoredHoney < HIVE_MAX_HONEY) {
      const bush = nextBushes.find((b) => b.nectarLeft > 0);
      if (!bush) break;
      rem -= HIVE_FORAGE_SECONDS;
      bush.nectarLeft -= 1;
      nextNectarBuffer += 1;
      if (nextNectarBuffer >= HIVE_NECTAR_PER_JAR) {
        nextNectarBuffer -= HIVE_NECTAR_PER_JAR;
        nextStoredHoney = Math.min(HIVE_MAX_HONEY, nextStoredHoney + 1);
      }
    }
    nextCycleSec =
      nextStoredHoney >= HIVE_MAX_HONEY || !nextBushes.some((b) => b.nectarLeft > 0)
        ? 0
        : rem;
  } else {
    nextCycleSec = 0;
  }

  return {
    ...state,
    farmPlots: plotsChanged ? nextPlots : state.farmPlots,
    cowMilkReadyAt: nextCowReadyAt,
    sheepWoolReadyAt: nextSheepReadyAt,
    coopEggCount: nextCoopCount,
    coopEggReadyAt: nextCoopReadyAt,
    nectarBushes: nextBushes.filter((b) => b.nectarLeft > 0),
    hiveStoredHoney: nextStoredHoney,
    hiveNectarBuffer: nextNectarBuffer,
    hiveCycleElapsedSec: nextCycleSec,
    farmTickAt: now,
  };
}

export function loadTownPlayerState(): TownPlayerState {
  const def = getDefaultTownPlayerState();
  try {
    const raw = window.localStorage.getItem(TOWN_STATE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<TownPlayerState>;

    // Migrate pre-existing saves so they receive starter wood axe, pickaxe, rod, net, hoe
    const hasToolStacksField =
      parsed.toolStacks !== undefined && typeof parsed.toolStacks === 'object';
    const migratedToolStacks: Partial<Record<ToolId, ToolStackEntry>> =
      hasToolStacksField ? { ...parsed.toolStacks } : getDefaultToolStacks();

    // Remove retired backpack watering can from legacy saves
    delete (migratedToolStacks as Record<string, unknown>).tool_watering_can;

    if (!migratedToolStacks.tool_rod_wood || migratedToolStacks.tool_rod_wood.count <= 0) {
      migratedToolStacks.tool_rod_wood = { count: 1, currentDurability: 25 };
    } else if (migratedToolStacks.tool_rod_wood.count > 1) {
      migratedToolStacks.tool_rod_wood = {
        ...migratedToolStacks.tool_rod_wood,
        count: 1,
      };
    }
    if (!migratedToolStacks.tool_net_wood || migratedToolStacks.tool_net_wood.count <= 0) {
      migratedToolStacks.tool_net_wood = { count: 1, currentDurability: 25 };
    } else if (migratedToolStacks.tool_net_wood.count > 1) {
      migratedToolStacks.tool_net_wood = {
        ...migratedToolStacks.tool_net_wood,
        count: 1,
      };
    }
    if (!migratedToolStacks.tool_tongs_wood || migratedToolStacks.tool_tongs_wood.count <= 0) {
      migratedToolStacks.tool_tongs_wood = { count: 1, currentDurability: 25 };
    } else if (migratedToolStacks.tool_tongs_wood.count > 1) {
      migratedToolStacks.tool_tongs_wood = {
        ...migratedToolStacks.tool_tongs_wood,
        count: 1,
      };
    }
    if (!parsed.valleyEconomyRebalanceGranted && (!migratedToolStacks.tool_hoe_wood || migratedToolStacks.tool_hoe_wood.count <= 0)) {
      migratedToolStacks.tool_hoe_wood = { count: 1, currentDurability: 48 };
    } else if (migratedToolStacks.tool_hoe_wood && migratedToolStacks.tool_hoe_wood.currentDurability > 48) {
      migratedToolStacks.tool_hoe_wood = {
        ...migratedToolStacks.tool_hoe_wood,
        currentDurability: 48,
      };
    }

    const validPetIds = new Set(PET_CATALOG.map((p) => p.id));
    const mapLegacyPetId = (id: string) =>
      id === 'pet_duckling' ? 'pet_chip' : id;
    const rawAdopted = Array.isArray(parsed.adoptedPets)
      ? parsed.adoptedPets.map(mapLegacyPetId).filter((id) => validPetIds.has(id))
      : [];
    const dedupAdopted = Array.from(new Set(rawAdopted));
    const needsStarterMouse = !parsed.starterMouseGranted;
    const adoptedPets =
      (needsStarterMouse || dedupAdopted.length === 0) &&
      !dedupAdopted.includes('pet_mouse')
        ? ['pet_mouse', ...dedupAdopted]
        : dedupAdopted;

    const rawActive =
      typeof parsed.activePetId === 'string'
        ? mapLegacyPetId(parsed.activePetId)
        : null;
    const sanitizedActive =
      rawActive && validPetIds.has(rawActive) && adoptedPets.includes(rawActive)
        ? rawActive
        : null;
    const activePetId =
      needsStarterMouse && !sanitizedActive
        ? 'pet_mouse'
        : sanitizedActive;

    const rawFishBasket = Array.isArray(parsed.fishBasket) ? parsed.fishBasket : [];
    const rawBugBasket = Array.isArray(parsed.bugBasket) ? parsed.bugBasket : [];
    const loadedFishBasket = rawFishBasket.map((f) => {
      if (!f || !f.fishId) return f;
      const normId = normalizeFishId(f.fishId);
      const fishDef = getFishDef(normId);
      return {
        ...f,
        fishId: normId,
        name: fishDef.name,
        rarity: fishDef.rarity,
        xuValue: parsed.economyUpdateV2Migrated
          ? f.xuValue
          : computeFishXuValue(fishDef, f.weightKg ?? 1),
      };
    });
    const loadedBugBasket = parsed.economyUpdateV2Migrated
      ? rawBugBasket
      : rawBugBasket.map((b) =>
          b && b.bugId
            ? {
                ...b,
                xuValue: computeBugXuValue(getBugDef(b.bugId), b.weightKg ?? 0.05),
              }
            : b,
        );

    const fishBasketCounts: Record<string, number> = {};
    for (const f of loadedFishBasket) {
      if (f && f.fishId) {
        fishBasketCounts[f.fishId] = (fishBasketCounts[f.fishId] ?? 0) + 1;
      }
    }
    const bugBasketCounts: Record<string, number> = {};
    for (const b of loadedBugBasket) {
      if (b && b.bugId) {
        bugBasketCounts[b.bugId] = (bugBasketCounts[b.bugId] ?? 0) + 1;
      }
    }

    const mergedFishRecords: Record<string, number> = {};
    if (parsed.critterBookZeroMigrationV1 && parsed.fishRecords) {
      for (const [rawId, kg] of Object.entries(parsed.fishRecords)) {
        const normId = normalizeFishId(rawId);
        if (typeof kg === 'number') {
          mergedFishRecords[normId] = Math.max(mergedFishRecords[normId] ?? 0, kg);
        }
      }
    }
    for (const f of loadedFishBasket) {
      if (f && f.fishId && typeof f.weightKg === 'number') {
        mergedFishRecords[f.fishId] = Math.max(mergedFishRecords[f.fishId] ?? 0, f.weightKg);
      }
    }
    const mergedBugRecords: Record<string, number> = parsed.critterBookZeroMigrationV1
      ? { ...(parsed.bugRecords ?? {}) }
      : {};
    for (const b of loadedBugBasket) {
      if (b && b.bugId && typeof b.weightKg === 'number') {
        mergedBugRecords[b.bugId] = Math.max(mergedBugRecords[b.bugId] ?? 0, b.weightKg);
      }
    }

    const mergedFishCatchCounts: Record<string, number> = {};
    if (parsed.fishCatchCounts) {
      for (const [rawId, c] of Object.entries(parsed.fishCatchCounts)) {
        const normId = normalizeFishId(rawId);
        if (typeof c === 'number') {
          mergedFishCatchCounts[normId] = Math.max(mergedFishCatchCounts[normId] ?? 0, c);
        }
      }
    }
    for (const [id, c] of Object.entries(fishBasketCounts)) {
      mergedFishCatchCounts[id] = Math.max(mergedFishCatchCounts[id] ?? 0, c);
    }
    for (const [id, kg] of Object.entries(mergedFishRecords)) {
      if (kg > 0) mergedFishCatchCounts[id] = Math.max(mergedFishCatchCounts[id] ?? 0, 1);
    }

    const mergedBugCatchCounts: Record<string, number> = {
      ...(parsed.bugCatchCounts ?? {}),
    };
    for (const [id, c] of Object.entries(bugBasketCounts)) {
      mergedBugCatchCounts[id] = Math.max(mergedBugCatchCounts[id] ?? 0, c);
    }
    for (const [id, kg] of Object.entries(mergedBugRecords)) {
      if (kg > 0) mergedBugCatchCounts[id] = Math.max(mergedBugCatchCounts[id] ?? 0, 1);
    }

    const mergedMushroomRecords: Record<string, number> = {
      ...(parsed.mushroomRecords ?? {}),
    };
    const mergedMushroomCounts: Record<string, number> = {
      ...(parsed.mushroomCounts ?? {}),
    };

    const loadedSeaBasket: CaughtSeaEntry[] = Array.isArray(parsed.seaBasket)
      ? parsed.seaBasket
          .filter((s) => s && typeof s.seaId === 'string')
          .map((s) => {
            const sDef = getSeaDef(s.seaId);
            const wt = typeof s.weightKg === 'number' ? s.weightKg : sDef.minWeightKg;
            return {
              ...s,
              name: sDef.name,
              rarity: sDef.rarity,
              weightKg: wt,
              xuValue:
                typeof s.xuValue === 'number' && s.xuValue > 0
                  ? s.xuValue
                  : computeSeaXuValue(sDef, wt),
            };
          })
      : [];
    const mergedSeaRecords: Record<string, number> = { ...(parsed.seaRecords ?? {}) };
    const mergedSeaCatchCounts: Record<string, number> = { ...(parsed.seaCatchCounts ?? {}) };
    for (const s of loadedSeaBasket) {
      mergedSeaRecords[s.seaId] = Math.max(mergedSeaRecords[s.seaId] ?? 0, s.weightKg);
      mergedSeaCatchCounts[s.seaId] = Math.max(mergedSeaCatchCounts[s.seaId] ?? 0, 1);
    }

    // Seed surface/cave Fish, Bug, and Mushroom at x1 in encyclopedia (leave Coral Island discoveries at 0)
    for (const f of FISH_CATALOG) {
      if (f.habitat === 'coral') continue;
      mergedFishCatchCounts[f.id] = Math.max(mergedFishCatchCounts[f.id] ?? 0, 1);
      mergedFishRecords[f.id] = Math.max(
        mergedFishRecords[f.id] ?? 0,
        Math.round(((f.minWeightKg + f.maxWeightKg) * 0.5) * 100) / 100,
      );
    }
    for (const b of BUG_CATALOG) {
      mergedBugCatchCounts[b.id] = Math.max(mergedBugCatchCounts[b.id] ?? 0, 1);
      mergedBugRecords[b.id] = Math.max(
        mergedBugRecords[b.id] ?? 0,
        Math.round(((b.minWeightKg + b.maxWeightKg) * 0.5) * 100) / 100,
      );
    }
    for (const m of MUSHROOM_CATALOG) {
      mergedMushroomCounts[m.id] = Math.max(mergedMushroomCounts[m.id] ?? 0, 1);
      mergedMushroomRecords[m.id] = Math.max(mergedMushroomRecords[m.id] ?? 0, 1);
    }

    const mergedInventory: Record<string, number> = {
      ...def.inventory,
      ...(parsed.inventory ?? {}),
    };
    if (!parsed.valleyStarterSeedsGranted) {
      mergedInventory.seed_strawberry = Math.max(3, mergedInventory.seed_strawberry ?? 0);
      mergedInventory.seed_carrot = Math.max(3, mergedInventory.seed_carrot ?? 0);
      mergedInventory.seed_tomato = Math.max(2, mergedInventory.seed_tomato ?? 0);
    }
    if (!parsed.valleyStage2SeedsGranted) {
      mergedInventory.seed_tulip_red = Math.max(2, mergedInventory.seed_tulip_red ?? 0);
      mergedInventory.seed_tulip_white = Math.max(2, mergedInventory.seed_tulip_white ?? 0);
    }
    if (!parsed.valleyEconomyRebalanceGranted) {
      mergedInventory.item_fertilizer = Math.max(2, mergedInventory.item_fertilizer ?? 0);
      mergedInventory.item_animal_feed = Math.max(3, mergedInventory.item_animal_feed ?? 0);
      mergedInventory.item_animal_med = Math.max(1, mergedInventory.item_animal_med ?? 0);
      mergedInventory.mat_wood = Math.max(4, mergedInventory.mat_wood ?? 0);
      mergedInventory.mat_stone = Math.max(3, mergedInventory.mat_stone ?? 0);
    }
    if (typeof mergedInventory.ing_apple === 'number') {
      mergedInventory.ing_apple = Math.max(0, Math.min(MAX_WILD_FRUIT_STACK, mergedInventory.ing_apple));
    }
    if (typeof mergedInventory.ing_berry === 'number') {
      mergedInventory.ing_berry = Math.max(0, Math.min(MAX_WILD_FRUIT_STACK, mergedInventory.ing_berry));
    }
    if (typeof mergedInventory.ing_coconut === 'number') {
      mergedInventory.ing_coconut = Math.max(0, Math.min(MAX_WILD_FRUIT_STACK, mergedInventory.ing_coconut));
    }

    const basePlots = createInitialFarmPlots();
    const mergedFarmPlots: Record<string, FarmPlotState> = { ...basePlots };
    if (parsed.farmPlots && typeof parsed.farmPlots === 'object') {
      for (const [k, v] of Object.entries(parsed.farmPlots)) {
        if (mergedFarmPlots[k] && v) {
          mergedFarmPlots[k] = { ...mergedFarmPlots[k], ...v };
        }
      }
    }

    const mergedCropRecords: Record<string, CropRecordEntry> = {
      ...getDefaultCropRecords(),
      ...(parsed.cropRecords ?? {}),
    };

    const mergedAnimalCare: Record<AnimalGroupKey, AnimalCareEntry> = {
      cow: {
        fed: parsed.animalCare?.cow?.fed ?? true,
        sick: parsed.animalCare?.cow?.sick ?? false,
      },
      coop: {
        fed: parsed.animalCare?.coop?.fed ?? true,
        sick: parsed.animalCare?.coop?.sick ?? false,
      },
      sheep: {
        fed: parsed.animalCare?.sheep?.fed ?? true,
        sick: parsed.animalCare?.sheep?.sick ?? false,
      },
    };

    const unlockedTops: TopOption[] = parsed.wardrobeShopMigrationV1 && Array.isArray(parsed.unlockedTops)
      ? Array.from(new Set<TopOption>(['explorer-vest', ...parsed.unlockedTops]))
      : ['explorer-vest'];
    const unlockedBottoms: BottomOption[] = parsed.wardrobeShopMigrationV1 && Array.isArray(parsed.unlockedBottoms)
      ? Array.from(new Set<BottomOption>(['adventure-shorts', ...parsed.unlockedBottoms]))
      : ['adventure-shorts'];
    const unlockedSets: SetOption[] = Array.isArray(parsed.unlockedSets)
      ? Array.from(new Set<SetOption>(['none', ...parsed.unlockedSets]))
      : ['none'];
    const unlockedShoes: ShoesOption[] = Array.isArray(parsed.unlockedShoes)
      ? Array.from(new Set<ShoesOption>(['none', ...parsed.unlockedShoes]))
      : ['none'];
    const unlockedHats: string[] = parsed.wardrobeShopMigrationV1 && Array.isArray(parsed.unlockedHats)
      ? Array.from(new Set<string>(['none', ...parsed.unlockedHats]))
      : ['none'];
    const unlockedProps: PropOption[] = parsed.wardrobeShopMigrationV1 && Array.isArray(parsed.unlockedProps)
      ? Array.from(new Set<PropOption>(['none', ...(parsed.unlockedProps as PropOption[])]))
      : ['none'];
    const redeemedCodes: string[] = Array.isArray(parsed.redeemedCodes)
      ? Array.from(new Set(parsed.redeemedCodes.filter((c): c is string => typeof c === 'string')))
      : [];
    const rawOwnedEggs: Record<string, OwnedEggProgress> = {};
    if (parsed.ownedEggs && typeof parsed.ownedEggs === 'object') {
      const nowMs = Date.now();
      for (const [eggId, rawVal] of Object.entries(parsed.ownedEggs)) {
        if (!rawVal || typeof rawVal !== 'object') continue;
        const val = rawVal as Partial<OwnedEggProgress>;
        if (typeof val.growthXp === 'number') {
          rawOwnedEggs[eggId] = syncCreatureProgress(
            {
              season: typeof val.season === 'number' ? val.season : 1,
              unlockedMaxStage: val.unlockedMaxStage ?? 0,
              growthXp: val.growthXp,
              hunger: typeof val.hunger === 'number' ? val.hunger : 55,
              happiness: typeof val.happiness === 'number' ? val.happiness : 55,
              lastUpdatedAt:
                typeof val.lastUpdatedAt === 'number' ? val.lastUpdatedAt : nowMs,
              purchasedAt:
                typeof val.purchasedAt === 'number' ? val.purchasedAt : nowMs,
            },
            nowMs,
          );
        } else {
          // Migrate earlier demo-mode egg entries to real Egg-stage progression
          const init = createInitialOwnedEggProgress(
            typeof val.season === 'number' ? val.season : 1,
            nowMs,
          );
          if (typeof val.purchasedAt === 'number') {
            init.purchasedAt = val.purchasedAt;
          }
          rawOwnedEggs[eggId] = init;
        }
      }
    }
    const dragonStage3Unlocked =
      (rawOwnedEggs.egg_dragon_poke?.unlockedMaxStage ?? 0) >= 3;
    const unlockedMounts: MountOption[] = Array.isArray(parsed.unlockedMounts)
      ? Array.from(
          new Set<MountOption>([
            'none',
            ...parsed.unlockedMounts.filter(
              (m): m is MountOption =>
                m === 'none' ||
                m === 'roller-skates' ||
                (m === 'dragon-poke' && dragonStage3Unlocked),
            ),
          ]),
        )
      : ['none'];
    if (dragonStage3Unlocked && !unlockedMounts.includes('dragon-poke')) {
      unlockedMounts.push('dragon-poke');
    }

    const activeEggPet =
      parsed.activeEggPet &&
      typeof parsed.activeEggPet.id === 'string' &&
      (parsed.activeEggPet.stage === 0 ||
        parsed.activeEggPet.stage === 1 ||
        parsed.activeEggPet.stage === 2) &&
      Boolean(rawOwnedEggs[parsed.activeEggPet.id]) &&
      parsed.activeEggPet.stage <= rawOwnedEggs[parsed.activeEggPet.id].unlockedMaxStage
        ? parsed.activeEggPet
        : null;

    const hydrated: TownPlayerState = {
      ...def,
      ...parsed,
      inventory: mergedInventory,
      craftedProducts: { ...(parsed.craftedProducts ?? {}) },
      dishInventory: { ...(parsed.dishInventory ?? {}) },
      hatchedCreatures: { ...(parsed.hatchedCreatures ?? {}) },
      ownedEggs: rawOwnedEggs,
      activeEggPet,
      ownedBlueprints: Array.isArray(parsed.ownedBlueprints)
        ? Array.from(
            new Set(
              parsed.ownedBlueprints.filter(
                (id): id is string => typeof id === 'string',
              ),
            ),
          )
        : [],
      ownedTools: Array.isArray(parsed.ownedTools) ? parsed.ownedTools : [],
      toolStacks: migratedToolStacks,
      equippedToolId:
        (parsed.equippedToolId as string) === 'tool_watering_can'
          ? null
          : parsed.equippedToolId ?? null,
      gatherGuideDismissed: Boolean(parsed.gatherGuideDismissed),
      adoptedPets,
      activePetId,
      starterMouseGranted: true,
      starterFishingBugToolsGranted: true,
      seaBasket: loadedSeaBasket,
      seaRecords: mergedSeaRecords,
      seaCatchCounts: mergedSeaCatchCounts,
      valleyStarterSeedsGranted: true,
      valleyStage2SeedsGranted: true,
      valleyEconomyRebalanceGranted: true,
      wardrobeShopMigrationV1: true,
      critterBookZeroMigrationV1: true,
      starterEncyclopediaX1V2: true,
      economyUpdateV2Migrated: true,
      economyUpdateV3Migrated: true,
      dailyQuestDate:
        typeof parsed.dailyQuestDate === 'string' && parsed.dailyQuestDate === getLocalDateKey()
          ? parsed.dailyQuestDate
          : getLocalDateKey(),
      dailyQuests:
        parsed.dailyQuestDate === getLocalDateKey() &&
        Array.isArray(parsed.dailyQuests) &&
        parsed.dailyQuests.length === DAILY_QUEST_COUNT
          ? parsed.dailyQuests
          : generateDailyQuests(getLocalDateKey()),
      dailyQuestBonusClaimed:
        parsed.dailyQuestDate === getLocalDateKey()
          ? Boolean(parsed.dailyQuestBonusClaimed)
          : false,
      monkiOrders:
        Array.isArray(parsed.monkiOrders) && parsed.monkiOrders.length === 8
          ? parsed.monkiOrders
          : createInitialMonkiOrderSlots(),
      monkiDailyDate:
        typeof parsed.monkiDailyDate === 'string'
          ? parsed.monkiDailyDate
          : getLocalDateKey(),
      monkiDailyCount:
        typeof parsed.monkiDailyCount === 'number'
          ? Math.max(0, parsed.monkiDailyCount)
          : 0,
      monkiClaimedMilestones: Array.isArray(parsed.monkiClaimedMilestones)
        ? parsed.monkiClaimedMilestones
        : [],
      farmPlots: mergedFarmPlots,
      farmTickAt: typeof parsed.farmTickAt === 'number' ? parsed.farmTickAt : Date.now(),
      cowMilkReadyAt:
        typeof parsed.cowMilkReadyAt === 'number' ? parsed.cowMilkReadyAt : Date.now(),
      coopEggReadyAt:
        typeof parsed.coopEggReadyAt === 'number' ? parsed.coopEggReadyAt : Date.now(),
      coopEggCount: typeof parsed.coopEggCount === 'number' ? parsed.coopEggCount : 2,
      sheepWoolReadyAt:
        typeof parsed.sheepWoolReadyAt === 'number' ? parsed.sheepWoolReadyAt : Date.now(),
      hiveHoneyReadyAt:
        typeof parsed.hiveHoneyReadyAt === 'number' ? parsed.hiveHoneyReadyAt : Date.now(),
      animalCare: mergedAnimalCare,
      kitchenSlots: Array.isArray(parsed.kitchenSlots) ? parsed.kitchenSlots : [],
      artisanSlots: Array.isArray(parsed.artisanSlots) ? parsed.artisanSlots : [],
      feedMillSlots: Array.isArray(parsed.feedMillSlots) ? parsed.feedMillSlots : [],
      cropRecords: mergedCropRecords,
      mutatedCropBasket: Array.isArray(parsed.mutatedCropBasket)
        ? parsed.economyUpdateV2Migrated
          ? parsed.mutatedCropBasket
          : parsed.mutatedCropBasket.map((m) => {
              const c = getCropById(m.cropId);
              return c
                ? {
                    ...m,
                    xuValue: computeMutatedCropXuValue(c, m.variant, m.weightKg),
                  }
                : m;
            })
        : [],
      fishBasket: loadedFishBasket,
      bugBasket: loadedBugBasket,
      fishRecords: mergedFishRecords,
      bugRecords: mergedBugRecords,
      mushroomRecords: mergedMushroomRecords,
      fishCatchCounts: mergedFishCatchCounts,
      bugCatchCounts: mergedBugCatchCounts,
      mushroomCounts: mergedMushroomCounts,
      nectarBushes: Array.isArray(parsed.nectarBushes)
        ? parsed.nectarBushes.filter((b) => b && b.nectarLeft > 0)
        : [],
      hiveStoredHoney:
        typeof parsed.hiveStoredHoney === 'number'
          ? Math.max(0, Math.min(HIVE_MAX_HONEY, parsed.hiveStoredHoney))
          : 0,
      hiveNectarBuffer:
        typeof parsed.hiveNectarBuffer === 'number' ? Math.max(0, parsed.hiveNectarBuffer) : 0,
      hiveCycleElapsedSec:
        typeof parsed.hiveCycleElapsedSec === 'number'
          ? Math.max(0, parsed.hiveCycleElapsedSec)
          : 0,
      energy:
        typeof parsed.energy === 'number' && Number.isFinite(parsed.energy)
          ? Math.max(0, Math.min(100, Math.round(parsed.energy)))
          : def.energy,
      happiness:
        typeof parsed.happiness === 'number' && Number.isFinite(parsed.happiness)
          ? Math.max(0, Math.min(100, Math.round(parsed.happiness)))
          : def.happiness,
      unlockedTops,
      unlockedBottoms,
      unlockedSets,
      unlockedShoes,
      unlockedHats,
      unlockedProps,
      unlockedMounts,
      redeemedCodes,
      furnitureInventory:
        parsed.furnitureInventory && typeof parsed.furnitureInventory === 'object'
          ? { ...parsed.furnitureInventory }
          : {},
      placedFurniture: Array.isArray(parsed.placedFurniture)
        ? parsed.placedFurniture.map((f) => ({ ...f }))
        : STARTER_PLACED_FURNITURE.map((f) => ({ ...f })),
      houseLightsOn:
        typeof parsed.houseLightsOn === 'boolean' ? parsed.houseLightsOn : true,
      openDoors:
        parsed.openDoors && typeof parsed.openDoors === 'object'
          ? { ...parsed.openDoors }
          : {},
      lampStates:
        parsed.lampStates && typeof parsed.lampStates === 'object'
          ? { ...parsed.lampStates }
          : {},
      valleyTerraformTiles: (() => {
        const clean: Record<string, TerraformPathKind> = {};
        if (parsed.valleyTerraformTiles && typeof parsed.valleyTerraformTiles === 'object') {
          for (const [k, v] of Object.entries(parsed.valleyTerraformTiles)) {
            if (isTerraformPathKind(v)) {
              clean[k] = v;
            }
          }
        }
        return clean;
      })(),
      valleyBridgeStyle: isBridgeStyleId(parsed.valleyBridgeStyle)
        ? parsed.valleyBridgeStyle
        : 'classic',
      villagerFriendships: (() => {
        const out: Record<string, VillagerFriendshipEntry> = {};
        for (const v of VILLAGER_CATALOG) {
          const raw =
            parsed.villagerFriendships && typeof parsed.villagerFriendships === 'object'
              ? parsed.villagerFriendships[v.id]
              : undefined;
          const base = getDefaultVillagerFriendship();
          out[v.id] =
            raw && typeof raw === 'object'
              ? {
                  points:
                    typeof raw.points === 'number' && Number.isFinite(raw.points)
                      ? Math.max(0, Math.min(100, Math.round(raw.points)))
                      : base.points,
                  lastTalkDate:
                    typeof raw.lastTalkDate === 'string' ? raw.lastTalkDate : null,
                  lastGiftDate:
                    typeof raw.lastGiftDate === 'string' ? raw.lastGiftDate : null,
                  giftsGivenCount:
                    typeof raw.giftsGivenCount === 'number' && Number.isFinite(raw.giftsGivenCount)
                      ? Math.max(0, Math.floor(raw.giftsGivenCount))
                      : 0,
                }
              : base;
        }
        return out;
      })(),
    };

    const progressed = applyOfflineFarmProgression(hydrated, Date.now());
    return ensureMonkiDailyState(progressed, Date.now());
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
