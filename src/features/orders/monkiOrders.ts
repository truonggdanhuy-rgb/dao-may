import {
  ARTISAN_RECIPES,
  CROP_CATALOG,
  KITCHEN_RECIPES,
  MutatedCropEntry,
  getCropById,
  getFarmItemSellPriceXu,
} from '../farming/farmingCatalog';
import { getLocalDateKey } from '../quests/dailyQuests';

export const MONKI_SLOT_COUNT = 8;
export const MONKI_MAX_DAILY_ORDERS = 20;
export const MONKI_TEAR_COOLDOWN_MS = 10 * 60 * 1000;

export const MONKI_MILESTONES: { count: number; bonusXu: number }[] = [
  { count: 5, bonusXu: 25 },
  { count: 10, bonusXu: 45 },
  { count: 20, bonusXu: 85 },
];

export interface MonkiOrderItem {
  itemId: string;
  qty: number;
}

export interface MonkiOrder {
  id: string;
  title: string;
  items: MonkiOrderItem[];
  rewardXu: number;
}

export interface MonkiOrderSlot {
  slotIndex: number;
  order: MonkiOrder | null;
  cooldownUntil: number | null;
}

const FARM_CROP_ITEM_IDS = CROP_CATALOG.map((c) => c.harvestItemId);
const WILD_FRUIT_ITEM_IDS = ['ing_apple', 'ing_berry', 'ing_coconut'];
const LIVESTOCK_ITEM_IDS = ['ing_egg', 'ing_milk', 'ing_wool', 'ing_honey'];
const FARM_ARTISAN_ITEM_IDS = ARTISAN_RECIPES.map((a) => a.id);
const KITCHEN_DISH_ITEM_IDS = KITCHEN_RECIPES.map((k) => k.id);

const ORDER_TITLES = [
  'Đơn Giao Chợ Sớm',
  'Giỏ Nông Sản Tươi',
  'Đặt Tiệc Quảng Trường',
  'Hộp Quà Thung Lũng',
  'Đơn Bếp Ấm Mây',
  'Chuyến Xe Rau Củ',
  'Đơn Quà Chiều Nắng',
  'Gói Thực Phẩm Xanh',
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getMonkiUnitPriceXu(itemId: string): number {
  return Math.max(2, Math.round(getFarmItemSellPriceXu(itemId) * 1.25));
}

export function generateMonkiOrder(): MonkiOrder {
  const roll = Math.random();
  const picked = new Map<string, number>();

  const addItem = (itemId: string, qty: number) => {
    picked.set(itemId, (picked.get(itemId) ?? 0) + qty);
  };

  if (roll < 0.34) {
    // 2-3 Farm Crops / Flowers / Wild Fruits (qty 1..3)
    const cropAndFruitPool = [...FARM_CROP_ITEM_IDS, ...WILD_FRUIT_ITEM_IDS];
    const numKinds = Math.random() < 0.55 ? 2 : 3;
    for (let i = 0; i < numKinds; i++) {
      const id = pickRandom(cropAndFruitPool);
      if (!picked.has(id)) {
        const qty =
          id === 'ing_pumpkin'
            ? 1
            : WILD_FRUIT_ITEM_IDS.includes(id)
              ? 2 + Math.floor(Math.random() * 2)
              : 1 + Math.floor(Math.random() * 2);
        addItem(id, qty);
      }
    }
    if (picked.size < 2) {
      addItem(pickRandom(LIVESTOCK_ITEM_IDS), 1);
    }
  } else if (roll < 0.68) {
    // 1 Kitchen Dish + 1 Farm Crop / Wild Fruit / Livestock item
    addItem(pickRandom(KITCHEN_DISH_ITEM_IDS), 1);
    const secondPool =
      Math.random() < 0.5
        ? FARM_CROP_ITEM_IDS
        : Math.random() < 0.5
          ? WILD_FRUIT_ITEM_IDS
          : LIVESTOCK_ITEM_IDS;
    const secondId = pickRandom(secondPool);
    addItem(secondId, secondId === 'ing_pumpkin' ? 1 : 1 + Math.floor(Math.random() * 2));
  } else {
    // 1 Artisan Good + 1 Farm / Fruit / Livestock item (or 2 Dishes)
    if (Math.random() < 0.72) {
      addItem(pickRandom(FARM_ARTISAN_ITEM_IDS), 1);
      addItem(
        pickRandom([...FARM_CROP_ITEM_IDS, ...WILD_FRUIT_ITEM_IDS, ...LIVESTOCK_ITEM_IDS]),
        1,
      );
    } else {
      const d1 = pickRandom(KITCHEN_DISH_ITEM_IDS);
      const d2 = pickRandom(KITCHEN_DISH_ITEM_IDS);
      addItem(d1, 1);
      if (d2 !== d1) addItem(d2, 1);
    }
  }

  const items: MonkiOrderItem[] = Array.from(picked.entries()).map(([itemId, qty]) => ({
    itemId,
    qty,
  }));

  const rewardXu = items.reduce(
    (sum, item) => sum + getMonkiUnitPriceXu(item.itemId) * item.qty,
    0,
  );

  return {
    id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: pickRandom(ORDER_TITLES),
    items,
    rewardXu: Math.max(5, rewardXu),
  };
}

export function createInitialMonkiOrderSlots(): MonkiOrderSlot[] {
  return Array.from({ length: MONKI_SLOT_COUNT }, (_, slotIndex) => ({
    slotIndex,
    order: generateMonkiOrder(),
    cooldownUntil: null,
  }));
}

export interface MonkiOrderStateSlice {
  monkiOrders: MonkiOrderSlot[];
  monkiDailyDate: string;
  monkiDailyCount: number;
  monkiClaimedMilestones: number[];
}

export function ensureMonkiDailyState<T extends MonkiOrderStateSlice>(
  state: T,
  now = Date.now(),
): T {
  const today = getLocalDateKey(now);
  let nextOrders = Array.isArray(state.monkiOrders) ? state.monkiOrders : [];
  let ordersChanged = nextOrders.length !== MONKI_SLOT_COUNT;

  if (ordersChanged) {
    nextOrders = Array.from({ length: MONKI_SLOT_COUNT }, (_, slotIndex) => {
      const existing = nextOrders[slotIndex];
      if (existing && (existing.order || existing.cooldownUntil)) {
        return { ...existing, slotIndex };
      }
      return {
        slotIndex,
        order: generateMonkiOrder(),
        cooldownUntil: null,
      };
    });
  } else {
    nextOrders = nextOrders.map((slot, idx) => {
      if (!slot.order && (!slot.cooldownUntil || now >= slot.cooldownUntil)) {
        ordersChanged = true;
        return {
          slotIndex: idx,
          order: generateMonkiOrder(),
          cooldownUntil: null,
        };
      }
      return slot;
    });
  }

  const dateReset = state.monkiDailyDate !== today;
  if (!ordersChanged && !dateReset) return state;

  return {
    ...state,
    monkiOrders: nextOrders,
    monkiDailyDate: today,
    monkiDailyCount: dateReset ? 0 : state.monkiDailyCount,
    monkiClaimedMilestones: dateReset ? [] : state.monkiClaimedMilestones,
  };
}

export interface MonkiDeliveryPreview {
  canDeliver: boolean;
  mutatedConsumed: MutatedCropEntry[];
  normalUsed: Record<string, number>;
  dishUsed: Record<string, number>;
  mutatedExtraXu: number;
  mutatedTotalValueXu: number;
}

export function previewMonkiOrderDelivery(
  state: {
    inventory: Record<string, number>;
    dishInventory: Record<string, number>;
    mutatedCropBasket: MutatedCropEntry[];
  },
  order: MonkiOrder,
): MonkiDeliveryPreview {
  const normalUsed: Record<string, number> = {};
  const dishUsed: Record<string, number> = {};
  const mutatedConsumed: MutatedCropEntry[] = [];
  const usedUids = new Set<string>();
  let mutatedExtraXu = 0;
  let mutatedTotalValueXu = 0;

  for (const req of order.items) {
    if (req.itemId.startsWith('dish_')) {
      const haveDish = (state.dishInventory[req.itemId] ?? 0) - (dishUsed[req.itemId] ?? 0);
      if (haveDish < req.qty) {
        return {
          canDeliver: false,
          mutatedConsumed: [],
          normalUsed: {},
          dishUsed: {},
          mutatedExtraXu: 0,
          mutatedTotalValueXu: 0,
        };
      }
      dishUsed[req.itemId] = (dishUsed[req.itemId] ?? 0) + req.qty;
      continue;
    }

    const haveNormal = (state.inventory[req.itemId] ?? 0) - (normalUsed[req.itemId] ?? 0);
    const takeNormal = Math.max(0, Math.min(haveNormal, req.qty));
    normalUsed[req.itemId] = (normalUsed[req.itemId] ?? 0) + takeNormal;
    const needMutated = req.qty - takeNormal;
    if (needMutated > 0) {
      const matching = state.mutatedCropBasket.filter(
        (m) =>
          !usedUids.has(m.uid) &&
          getCropById(m.cropId)?.harvestItemId === req.itemId,
      );
      if (matching.length < needMutated) {
        return {
          canDeliver: false,
          mutatedConsumed: [],
          normalUsed: {},
          dishUsed: {},
          mutatedExtraXu: 0,
          mutatedTotalValueXu: 0,
        };
      }
      const normalUnitMonkiXu = getMonkiUnitPriceXu(req.itemId);
      for (const picked of matching.slice(0, needMutated)) {
        usedUids.add(picked.uid);
        mutatedConsumed.push(picked);
        mutatedTotalValueXu += picked.xuValue;
        mutatedExtraXu += Math.max(0, picked.xuValue - normalUnitMonkiXu);
      }
    }
  }

  return {
    canDeliver: true,
    mutatedConsumed,
    normalUsed,
    dishUsed,
    mutatedExtraXu,
    mutatedTotalValueXu,
  };
}
