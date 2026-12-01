export type CropMutationVariant = 'normal' | 'giant' | 'gold' | 'rainbow';

export interface CropDef {
  id: string;
  seedId: string;
  seedName: string;
  harvestItemId: string;
  harvestName: string;
  harvestQty: number;
  growSeconds: number; // Base grow duration without watering
  waterSpeedMultiplier: number; // Gentle speedup when watered (1.35x -> ~26% faster)
  minWeightKg: number;
  maxWeightKg: number;
  color: string;
  isFlower?: boolean;
  flowerSpecies?: 'tulip' | 'rose';
  hybridOnly?: boolean;
  hybridHint?: string;
  seedCostXu?: number;
  seedBarter?: { itemId: string; qty: number };
}

export const CROP_CATALOG: CropDef[] = [
  {
    id: 'strawberry',
    seedId: 'seed_strawberry',
    seedName: 'Hạt Giống Dâu',
    harvestItemId: 'ing_strawberry',
    harvestName: 'Dâu Tây Mọng',
    harvestQty: 2,
    growSeconds: 32,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.25,
    maxWeightKg: 0.75,
    color: '#EC4899',
    seedBarter: { itemId: 'mat_wood', qty: 1 },
  },
  {
    id: 'wheat',
    seedId: 'seed_wheat',
    seedName: 'Hạt Lúa Mì',
    harvestItemId: 'ing_flour',
    harvestName: 'Bột Mì Thơm',
    harvestQty: 2,
    growSeconds: 40,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.4,
    maxWeightKg: 1.2,
    color: '#EAB308',
    seedBarter: { itemId: 'mat_wood', qty: 1 },
  },
  {
    id: 'carrot',
    seedId: 'seed_carrot',
    seedName: 'Hạt Cà Rốt',
    harvestItemId: 'ing_carrot',
    harvestName: 'Cà Rốt Giòn',
    harvestQty: 2,
    growSeconds: 48,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.35,
    maxWeightKg: 1.15,
    color: '#F97316',
    seedBarter: { itemId: 'mat_wood', qty: 1 },
  },
  {
    id: 'tomato',
    seedId: 'seed_tomato',
    seedName: 'Hạt Cà Chua',
    harvestItemId: 'ing_tomato',
    harvestName: 'Cà Chua Bi',
    harvestQty: 2,
    growSeconds: 56,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.3,
    maxWeightKg: 0.95,
    color: '#EF4444',
    seedBarter: { itemId: 'mat_wood', qty: 1 },
  },
  {
    id: 'corn',
    seedId: 'seed_corn',
    seedName: 'Hạt Bắp Ngọt',
    harvestItemId: 'ing_corn',
    harvestName: 'Bắp Ngọt Vàng',
    harvestQty: 2,
    growSeconds: 68,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.45,
    maxWeightKg: 1.35,
    color: '#FACC15',
    seedCostXu: 1,
  },
  {
    id: 'pumpkin',
    seedId: 'seed_pumpkin',
    seedName: 'Hạt Bí Ngô',
    harvestItemId: 'ing_pumpkin',
    harvestName: 'Bí Ngô Tròn',
    harvestQty: 1,
    growSeconds: 88,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 3.2,
    maxWeightKg: 6.4,
    color: '#EA580C',
    seedCostXu: 1,
  },
  // Base Flowers (Sold by Farmer Tom, cross-breed when planted adjacent & watered!)
  {
    id: 'tulip_red',
    seedId: 'seed_tulip_red',
    seedName: 'Hạt Tulip Đỏ',
    harvestItemId: 'ing_tulip_red',
    harvestName: 'Hoa Tulip Đỏ',
    harvestQty: 1,
    growSeconds: 36,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.12,
    maxWeightKg: 0.28,
    color: '#EF4444',
    isFlower: true,
    flowerSpecies: 'tulip',
    seedBarter: { itemId: 'mat_stone', qty: 1 },
  },
  {
    id: 'tulip_white',
    seedId: 'seed_tulip_white',
    seedName: 'Hạt Tulip Trắng',
    harvestItemId: 'ing_tulip_white',
    harvestName: 'Hoa Tulip Trắng',
    harvestQty: 1,
    growSeconds: 36,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.12,
    maxWeightKg: 0.28,
    color: '#F8FAFC',
    isFlower: true,
    flowerSpecies: 'tulip',
    seedBarter: { itemId: 'mat_stone', qty: 1 },
  },
  {
    id: 'tulip_yellow',
    seedId: 'seed_tulip_yellow',
    seedName: 'Hạt Tulip Vàng',
    harvestItemId: 'ing_tulip_yellow',
    harvestName: 'Hoa Tulip Vàng',
    harvestQty: 1,
    growSeconds: 36,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.12,
    maxWeightKg: 0.28,
    color: '#FACC15',
    isFlower: true,
    flowerSpecies: 'tulip',
    seedBarter: { itemId: 'mat_stone', qty: 1 },
  },
  {
    id: 'rose_red',
    seedId: 'seed_rose_red',
    seedName: 'Hạt Hồng Đỏ',
    harvestItemId: 'ing_rose_red',
    harvestName: 'Hoa Hồng Đỏ',
    harvestQty: 1,
    growSeconds: 42,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.15,
    maxWeightKg: 0.34,
    color: '#E11D48',
    isFlower: true,
    flowerSpecies: 'rose',
    seedCostXu: 1,
  },
  {
    id: 'rose_white',
    seedId: 'seed_rose_white',
    seedName: 'Hạt Hồng Trắng',
    harvestItemId: 'ing_rose_white',
    harvestName: 'Hoa Hồng Trắng',
    harvestQty: 1,
    growSeconds: 42,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.15,
    maxWeightKg: 0.34,
    color: '#FFFDF7',
    isFlower: true,
    flowerSpecies: 'rose',
    seedCostXu: 1,
  },
  // Rare Hybrid Flowers (Animal Crossing cross-breeding!)
  {
    id: 'tulip_pink',
    seedId: 'seed_tulip_pink',
    seedName: 'Hạt Tulip Hồng',
    harvestItemId: 'ing_tulip_pink',
    harvestName: 'Tulip Hồng Lai',
    harvestQty: 1,
    growSeconds: 38,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.16,
    maxWeightKg: 0.36,
    color: '#F472B6',
    isFlower: true,
    flowerSpecies: 'tulip',
    hybridOnly: true,
    hybridHint: 'Tulip Đỏ + Tulip Trắng',
  },
  {
    id: 'tulip_purple',
    seedId: 'seed_tulip_purple',
    seedName: 'Hạt Tulip Tím',
    harvestItemId: 'ing_tulip_purple',
    harvestName: 'Tulip Tím Hiếm',
    harvestQty: 1,
    growSeconds: 40,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.18,
    maxWeightKg: 0.4,
    color: '#A855F7',
    isFlower: true,
    flowerSpecies: 'tulip',
    hybridOnly: true,
    hybridHint: 'Tulip Đỏ + Tulip Vàng',
  },
  {
    id: 'tulip_black',
    seedId: 'seed_tulip_black',
    seedName: 'Hạt Tulip Đen',
    harvestItemId: 'ing_tulip_black',
    harvestName: 'Tulip Đen Huyền',
    harvestQty: 1,
    growSeconds: 44,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.2,
    maxWeightKg: 0.45,
    color: '#1E1B24',
    isFlower: true,
    flowerSpecies: 'tulip',
    hybridOnly: true,
    hybridHint: 'Tulip Đỏ + Tulip Đỏ',
  },
  {
    id: 'rose_blue',
    seedId: 'seed_rose_blue',
    seedName: 'Hạt Hồng Xanh',
    harvestItemId: 'ing_rose_blue',
    harvestName: 'Hồng Xanh Dương',
    harvestQty: 1,
    growSeconds: 48,
    waterSpeedMultiplier: 1.35,
    minWeightKg: 0.22,
    maxWeightKg: 0.5,
    color: '#3B82F6',
    isFlower: true,
    flowerSpecies: 'rose',
    hybridOnly: true,
    hybridHint: 'Hồng Đỏ + Hồng Trắng',
  },
];

export const BUYABLE_SEED_CROPS: CropDef[] = CROP_CATALOG.filter((c) => !c.hybridOnly);

export function getCropBySeedId(seedId: string): CropDef | undefined {
  return CROP_CATALOG.find((c) => c.seedId === seedId);
}

export function getCropById(cropId: string): CropDef | undefined {
  return CROP_CATALOG.find((c) => c.id === cropId);
}

export function getCropByHarvestItemId(itemId: string): CropDef | undefined {
  return CROP_CATALOG.find((c) => c.harvestItemId === itemId);
}

/**
 * Animal Crossing-style adjacent flower cross-breeding rules.
 * Checks two neighboring crop IDs and returns a possible hybrid child crop ID.
 */
export function resolveFlowerHybrid(cropA: string, cropB: string): string | null {
  const pair = [cropA, cropB].sort().join('+');
  switch (pair) {
    case 'tulip_red+tulip_white':
      return 'tulip_pink';
    case 'tulip_red+tulip_yellow':
    case 'tulip_pink+tulip_yellow':
      return 'tulip_purple';
    case 'tulip_red+tulip_red':
      return 'tulip_black';
    case 'rose_red+rose_white':
    case 'rose_red+tulip_purple':
      return 'rose_blue';
    default:
      return null;
  }
}

export function rollCropMutationVariant(
  crop: CropDef,
  fertilized = false,
): CropMutationVariant {
  const mult = fertilized ? 2.0 : 1.0;
  const r = Math.random();
  if (r < 0.04 * mult) return 'rainbow';
  if (r < 0.12 * mult) return 'gold';
  if (r < 0.24 * mult && !crop.isFlower) return 'giant';
  return 'normal';
}

export function rollCropHarvestOutcome(
  crop: CropDef,
  fixedVariant?: CropMutationVariant,
): {
  weightKg: number;
  variant: CropMutationVariant;
  isGiantHug: boolean;
} {
  const variant = fixedVariant ?? rollCropMutationVariant(crop);

  const baseKg =
    crop.minWeightKg + Math.random() * (crop.maxWeightKg - crop.minWeightKg);
  const mult =
    variant === 'giant'
      ? 2.8 + Math.random() * 1.15
      : variant === 'rainbow'
        ? 1.85
        : variant === 'gold'
          ? 1.45
          : 1.0;

  const weightKg = Number((baseKg * mult).toFixed(2));
  const isGiantHug = variant === 'giant' || weightKg >= 8.0;
  return { weightKg, variant, isGiantHug };
}

export interface KitchenRecipeDef {
  id: string; // e.g. 'dish_strawberry_cake'
  name: string;
  category?: 'savory' | 'sweet';
  cookSeconds: number;
  ingredients: { itemId: string; qty: number }[];
  energyGain: number;
  happinessGain: number;
  color: string;
}

export const KITCHEN_RECIPES: KitchenRecipeDef[] = [
  {
    id: 'dish_tomato_egg',
    name: 'Đĩa Trứng Cà Chua',
    category: 'savory',
    cookSeconds: 8,
    ingredients: [
      { itemId: 'ing_egg', qty: 1 },
      { itemId: 'ing_tomato', qty: 1 },
    ],
    energyGain: 22,
    happinessGain: 15,
    color: '#EF4444',
  },
  {
    id: 'dish_strawberry_cake',
    name: 'Bánh Kem Dâu Mây',
    category: 'sweet',
    cookSeconds: 10,
    ingredients: [
      { itemId: 'ing_strawberry', qty: 1 },
      { itemId: 'ing_milk', qty: 1 },
      { itemId: 'ing_flour', qty: 1 },
    ],
    energyGain: 26,
    happinessGain: 24,
    color: '#EC4899',
  },
  {
    id: 'dish_honey_pancake',
    name: 'Bánh Kếch Mật Ong',
    category: 'sweet',
    cookSeconds: 9,
    ingredients: [
      { itemId: 'ing_flour', qty: 1 },
      { itemId: 'ing_milk', qty: 1 },
      { itemId: 'ing_honey', qty: 1 },
    ],
    energyGain: 24,
    happinessGain: 28,
    color: '#F59E0B',
  },
  {
    id: 'dish_berry_crepe',
    name: 'Bánh Crepe Quả Mọng',
    category: 'sweet',
    cookSeconds: 9,
    ingredients: [
      { itemId: 'ing_flour', qty: 1 },
      { itemId: 'ing_egg', qty: 1 },
      { itemId: 'ing_berry', qty: 1 },
    ],
    energyGain: 22,
    happinessGain: 27,
    color: '#818CF8',
  },
  {
    id: 'dish_strawberry_parfait',
    name: 'Kem Ly Dâu Tây Mây',
    category: 'sweet',
    cookSeconds: 8,
    ingredients: [
      { itemId: 'ing_strawberry', qty: 1 },
      { itemId: 'ing_milk', qty: 1 },
      { itemId: 'ing_honey', qty: 1 },
    ],
    energyGain: 20,
    happinessGain: 30,
    color: '#F472B6',
  },
  {
    id: 'dish_floral_macaron',
    name: 'Đĩa Macaron Hoa Ngọt',
    category: 'sweet',
    cookSeconds: 10,
    ingredients: [
      { itemId: 'ing_flour', qty: 1 },
      { itemId: 'ing_egg', qty: 1 },
      { itemId: 'ing_strawberry', qty: 1 },
      { itemId: 'ing_honey', qty: 1 },
    ],
    energyGain: 26,
    happinessGain: 32,
    color: '#EC4899',
  },
  {
    id: 'dish_pumpkin_soup',
    name: 'Súp Bí Ngô Kem Sữa',
    category: 'savory',
    cookSeconds: 10,
    ingredients: [
      { itemId: 'ing_pumpkin', qty: 1 },
      { itemId: 'ing_milk', qty: 1 },
    ],
    energyGain: 28,
    happinessGain: 18,
    color: '#F97316',
  },
  {
    id: 'dish_butter_corn',
    name: 'Bắp Nướng Bơ Mật',
    category: 'savory',
    cookSeconds: 8,
    ingredients: [
      { itemId: 'ing_corn', qty: 1 },
      { itemId: 'ing_milk', qty: 1 },
    ],
    energyGain: 20,
    happinessGain: 19,
    color: '#FACC15',
  },
  {
    id: 'dish_carrot_cookies',
    name: 'Bánh Quy Cà Rốt',
    category: 'sweet',
    cookSeconds: 9,
    ingredients: [
      { itemId: 'ing_carrot', qty: 1 },
      { itemId: 'ing_egg', qty: 1 },
      { itemId: 'ing_flour', qty: 1 },
    ],
    energyGain: 18,
    happinessGain: 22,
    color: '#FB923C',
  },
  {
    id: 'dish_custard_pudding',
    name: 'Pudding Trứng Sữa',
    category: 'sweet',
    cookSeconds: 8,
    ingredients: [
      { itemId: 'ing_egg', qty: 1 },
      { itemId: 'ing_milk', qty: 1 },
    ],
    energyGain: 16,
    happinessGain: 24,
    color: '#F59E0B',
  },
  {
    id: 'dish_farm_salad',
    name: 'Salad Cầu Vồng Vườn',
    category: 'savory',
    cookSeconds: 8,
    ingredients: [
      { itemId: 'ing_carrot', qty: 1 },
      { itemId: 'ing_tomato', qty: 1 },
      { itemId: 'ing_strawberry', qty: 1 },
    ],
    energyGain: 24,
    happinessGain: 18,
    color: '#22C55E',
  },
  {
    id: 'dish_apple_pie',
    name: 'Bánh Pie Táo Thung Lũng',
    category: 'sweet',
    cookSeconds: 11,
    ingredients: [
      { itemId: 'ing_apple', qty: 1 },
      { itemId: 'ing_egg', qty: 1 },
      { itemId: 'ing_flour', qty: 1 },
    ],
    energyGain: 27,
    happinessGain: 25,
    color: '#E11D48',
  },
  {
    id: 'dish_cheese_toast',
    name: 'Bánh Mì Nướng Phô Mai',
    category: 'savory',
    cookSeconds: 10,
    ingredients: [
      { itemId: 'art_butter_bread', qty: 1 },
      { itemId: 'art_cheese', qty: 1 },
    ],
    energyGain: 34,
    happinessGain: 30,
    color: '#F59E0B',
  },
  {
    id: 'dish_jam_tea_set',
    name: 'Set Trà Hoa & Mứt Dâu',
    category: 'sweet',
    cookSeconds: 10,
    ingredients: [
      { itemId: 'art_flower_tea', qty: 1 },
      { itemId: 'art_strawberry_jam', qty: 1 },
    ],
    energyGain: 30,
    happinessGain: 34,
    color: '#EC4899',
  },
];

export function getKitchenRecipe(dishId: string): KitchenRecipeDef | undefined {
  return KITCHEN_RECIPES.find((r) => r.id === dishId);
}

export interface ArtisanRecipeDef {
  id: string;
  name: string;
  machineLabel: string;
  processSeconds: number;
  ingredients: { itemId: string; qty: number; anyFlower?: boolean }[];
  energyGain: number;
  happinessGain: number;
  color: string;
}

export const ARTISAN_RECIPES: ArtisanRecipeDef[] = [
  {
    id: 'art_strawberry_jam',
    name: 'Mứt Dâu Tây',
    machineLabel: 'Nồi Ép Mứt',
    processSeconds: 14,
    ingredients: [{ itemId: 'ing_strawberry', qty: 2 }],
    energyGain: 16,
    happinessGain: 18,
    color: '#E11D48',
  },
  {
    id: 'art_cheese',
    name: 'Phô Mai Vàng',
    machineLabel: 'Máy Ủ Phô Mai',
    processSeconds: 16,
    ingredients: [{ itemId: 'ing_milk', qty: 2 }],
    energyGain: 20,
    happinessGain: 14,
    color: '#FACC15',
  },
  {
    id: 'art_apple_juice',
    name: 'Nước Ép Táo',
    machineLabel: 'Máy Ép Trái Cây',
    processSeconds: 12,
    ingredients: [{ itemId: 'ing_apple', qty: 2 }],
    energyGain: 18,
    happinessGain: 16,
    color: '#EF4444',
  },
  {
    id: 'art_flower_tea',
    name: 'Trà Hoa Mật Ong',
    machineLabel: 'Ấm Ủ Trà Hoa',
    processSeconds: 14,
    ingredients: [
      { itemId: 'any_flower', qty: 1, anyFlower: true },
      { itemId: 'ing_honey', qty: 1 },
    ],
    energyGain: 14,
    happinessGain: 24,
    color: '#C084FC',
  },
  {
    id: 'art_butter_bread',
    name: 'Bánh Mì Bơ Sữa',
    machineLabel: 'Cối Xay & Lò Nướng',
    processSeconds: 15,
    ingredients: [
      { itemId: 'ing_flour', qty: 1 },
      { itemId: 'ing_milk', qty: 1 },
    ],
    energyGain: 22,
    happinessGain: 16,
    color: '#EA9343',
  },
];

export function getArtisanRecipe(artId: string): ArtisanRecipeDef | undefined {
  return ARTISAN_RECIPES.find((r) => r.id === artId);
}

export const FLOWER_ITEM_IDS = CROP_CATALOG.filter((c) => c.isFlower).map(
  (c) => c.harvestItemId,
);

export const VALLEY_GRID_COLS = 8;
export const VALLEY_GRID_ROWS = 6;

export type FarmPlotStage = 'grass' | 'tilled' | 'planted' | 'ready';

export interface FarmPlotState {
  id: string; // e.g. 'plot_0_0'
  col: number;
  row: number;
  stage: FarmPlotStage;
  cropId: string | null;
  watered: boolean;
  fertilized?: boolean;
  elapsedSec: number; // Accumulated effective growth seconds
  mutation?: CropMutationVariant;
}

export type AnimalGroupKey = 'cow' | 'coop' | 'sheep';

export interface AnimalCareEntry {
  fed: boolean;
  sick: boolean;
}

export interface ValleySupplyDef {
  id: 'item_fertilizer' | 'item_animal_feed' | 'item_animal_med';
  name: string;
  effectLabel: string;
  packQty: number;
  costXu: number;
  color: string;
}

export const VALLEY_SUPPLY_CATALOG: ValleySupplyDef[] = [
  {
    id: 'item_fertilizer',
    name: 'Phân Bón Hữu Cơ',
    effectLabel: 'Lớn nhanh + x2 tỉ lệ đột biến',
    packQty: 3,
    costXu: 1,
    color: '#65A30D',
  },
  {
    id: 'item_animal_feed',
    name: 'Thức Ăn Chăn Nuôi',
    effectLabel: 'Cho Bò / Gà / Cừu ăn no',
    packQty: 4,
    costXu: 1,
    color: '#D97706',
  },
  {
    id: 'item_animal_med',
    name: 'Thuốc Thú Y',
    effectLabel: 'Chữa khỏi bệnh cho vật nuôi',
    packQty: 2,
    costXu: 1,
    color: '#E11D48',
  },
];

export const FERTILIZER_SPEED_MULTIPLIER = 1.65;
export const ANIMAL_HUNGRY_TICK_RATE = 0.4; // 2.5x slower when hungry
export const ANIMAL_SICK_CHANCE = 0.18; // 18% chance after production cycle

export interface CookingSlotState {
  slotIndex: number; // 0, 1, 2
  recipeId: string;
  startedAt: number;
  finishAt: number;
}

export interface CropRecordEntry {
  maxKg: number;
  count: number;
  hasGiant: boolean;
  hasGold: boolean;
  hasRainbow: boolean;
}

export function getPlotId(col: number, row: number): string {
  return `plot_${col}_${row}`;
}

export function createInitialFarmPlots(): Record<string, FarmPlotState> {
  const plots: Record<string, FarmPlotState> = {};
  for (let r = 0; r < VALLEY_GRID_ROWS; r++) {
    for (let c = 0; c < VALLEY_GRID_COLS; c++) {
      const id = getPlotId(c, r);
      plots[id] = {
        id,
        col: c,
        row: r,
        stage: 'grass',
        cropId: null,
        watered: false,
        elapsedSec: 0,
        mutation: 'normal',
      };
    }
  }
  return plots;
}

export const VALLEY_INGREDIENT_DEFS: {
  id: string;
  name: string;
  color: string;
}[] = [
  ...CROP_CATALOG.map((c) => ({
    id: c.harvestItemId,
    name: c.harvestName,
    color: c.color,
  })),
  ...CROP_CATALOG.map((c) => ({
    id: c.seedId,
    name: c.seedName,
    color: c.color,
  })),
  {
    id: 'ing_milk',
    name: 'Sữa Tươi Đảo Mây',
    color: '#F8FAFC',
  },
  {
    id: 'ing_egg',
    name: 'Trứng Gà Tươi',
    color: '#FEF3C7',
  },
  {
    id: 'ing_wool',
    name: 'Lông Cừu Bông',
    color: '#FFFBEB',
  },
  {
    id: 'ing_honey',
    name: 'Mật Ong Rừng Hoa',
    color: '#F59E0B',
  },
  ...ARTISAN_RECIPES.map((a) => ({
    id: a.id,
    name: a.name,
    color: a.color,
  })),
  ...VALLEY_SUPPLY_CATALOG.map((s) => ({
    id: s.id,
    name: s.name,
    color: s.color,
  })),
];

export interface MutatedCropEntry {
  uid: string;
  cropId: string;
  name: string;
  variant: Exclude<CropMutationVariant, 'normal'>;
  weightKg: number;
  xuValue: number;
  harvestedAt: number;
}

/**
 * Balanced Xu Mây pricing for mutated crops sold at Bác Tom's stall:
 * rewards gardening slightly while keeping bug-catching & fishing meaningful.
 * Giant mutations scale upward strictly with weightKg.
 */
export function computeMutatedCropXuValue(
  crop: CropDef,
  variant: CropMutationVariant,
  weightKg: number,
): number {
  if (variant === 'normal') return 0;
  const isPremiumSeed = Boolean(crop.seedCostXu || crop.hybridOnly);
  if (variant === 'gold') {
    return isPremiumSeed ? 2 : 1;
  }
  if (variant === 'rainbow') {
    return isPremiumSeed ? 3 : 2;
  }
  // 'giant': scales upward cleanly with weightKg
  const minGiant = crop.minWeightKg * 2.8;
  const maxGiant = crop.maxWeightKg * 3.95;
  const ratio =
    maxGiant > minGiant
      ? Math.max(0, Math.min(1, (weightKg - minGiant) / (maxGiant - minGiant)))
      : 0.5;
  if (crop.id === 'pumpkin') {
    if (weightKg >= 20) return 4;
    if (weightKg >= 14) return 3;
    return 2;
  }
  if (isPremiumSeed) {
    return ratio >= 0.52 ? 3 : 2;
  }
  return ratio >= 0.48 ? 2 : 1;
}

export interface FeedMillRecipeDef {
  id: string;
  cropItemId: string;
  name: string;
  yieldQty: number;
  processSeconds: number;
  color: string;
}

export const FEED_MILL_RECIPES: FeedMillRecipeDef[] = [
  {
    id: 'feed_wheat',
    cropItemId: 'ing_flour',
    name: 'Cám Lúa Mì',
    yieldQty: 3,
    processSeconds: 8,
    color: '#EAB308',
  },
  {
    id: 'feed_carrot',
    cropItemId: 'ing_carrot',
    name: 'Viên Cà Rốt',
    yieldQty: 3,
    processSeconds: 8,
    color: '#F97316',
  },
  {
    id: 'feed_tomato',
    cropItemId: 'ing_tomato',
    name: 'Cám Cà Chua',
    yieldQty: 3,
    processSeconds: 8,
    color: '#EF4444',
  },
  {
    id: 'feed_corn',
    cropItemId: 'ing_corn',
    name: 'Bắp Nghiền Bổ Dưỡng',
    yieldQty: 4,
    processSeconds: 9,
    color: '#FACC15',
  },
  {
    id: 'feed_pumpkin',
    cropItemId: 'ing_pumpkin',
    name: 'Bánh Nén Bí Ngô',
    yieldQty: 5,
    processSeconds: 10,
    color: '#EA580C',
  },
];

export function getFeedMillRecipe(id: string): FeedMillRecipeDef | undefined {
  return FEED_MILL_RECIPES.find((r) => r.id === id);
}

export const COW_MILK_COOLDOWN_MS = 40_000;
export const COOP_EGG_COOLDOWN_MS = 32_000;
export const COOP_MAX_EGGS = 3;
export const SHEEP_WOOL_COOLDOWN_MS = 45_000;
export const HIVE_HONEY_COOLDOWN_MS = 36_000;
export const MAX_SIMULTANEOUS_COOK_SLOTS = 3;
export const MAX_ARTISAN_SLOTS = 3;
export const MAX_FEED_MILL_SLOTS = 3;
