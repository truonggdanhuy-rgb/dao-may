import React, { useMemo, useState } from 'react';
import {
  Axe,
  Backpack,
  Bug,
  Fish,
  Hammer,
  Hand,
  Package,
  Pickaxe,
  Scissors,
  Sprout,
  UtensilsCrossed,
  Waves,
  X,
} from 'lucide-react';
import {
  ARTISAN_RECIPES,
  KITCHEN_RECIPES,
  getCropById,
  getKitchenRecipe,
} from '../features/farming/farmingCatalog';
import { getMushroomSoupDef } from '../features/mushrooms/mushroomSoupCatalog';
import {
  MAX_TOOL_STACK,
  MAX_WILD_FRUIT_STACK,
  TOOL_CATALOG,
  TOOL_REPAIR_COST,
  ToolCategory,
  ToolId,
  TownPlayerState,
  getItemDisplayName,
  getToolDef,
  isRepairableTool,
} from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

export type BackpackTab = 'bag' | 'equip';
type BagCategoryFilter = 'gather' | 'ingredient' | 'fish' | 'bug' | 'sea' | 'crafted';
type EquipCategoryFilter = ToolCategory;

interface BackpackModalProps {
  open: boolean;
  activeTab: BackpackTab;
  onChangeTab: (tab: BackpackTab) => void;
  onClose: () => void;
  townState: TownPlayerState;
  onEquipTool: (toolId: ToolId | null) => void;
  onRepairTool?: (toolId: ToolId) => void;
  onHoldDish?: (dishId: string) => void;
  onEatDish?: (dishId: string) => void;
  onEatFruit?: (itemId: string) => void;
  onHoldFossil?: (fossilId: 'mat_fossil_shell' | 'mat_fossil_clam') => void;
  heldFossilId?: string | null;
}

const GATHER_IDS = new Set([
  'mat_wood',
  'mat_stone',
  'mat_cloth',
  'mat_iron',
  'mat_crystal',
  'ore_iron',
  'ore_gold',
  'mat_diamond',
  'mat_fossil_shell',
  'mat_fossil_clam',
  'mat_bamboo',
  'mat_bamboo_shoot',
  'item_egg_elixir',
]);

const WILD_FRUIT_IDS = new Set(['ing_apple', 'ing_berry', 'ing_coconut']);

export const BackpackModal: React.FC<BackpackModalProps> = ({
  open,
  activeTab,
  onChangeTab,
  onClose,
  townState,
  onEquipTool,
  onRepairTool,
  onHoldDish,
  onEatDish,
  onEatFruit,
  onHoldFossil,
  heldFossilId,
}) => {
  const [bagFilter, setBagFilter] = useState<BagCategoryFilter>('gather');
  const [equipFilter, setEquipFilter] = useState<EquipCategoryFilter>('axe');

  const gatherItems = useMemo(() => {
    const list: { id: string; name: string; qty: number; edibleFruit: boolean }[] = [];
    for (const [id, qty] of Object.entries(townState.inventory)) {
      if (qty <= 0) continue;
      if (GATHER_IDS.has(id) || WILD_FRUIT_IDS.has(id) || id.startsWith('mushroom_')) {
        list.push({
          id,
          name: getItemDisplayName(id),
          qty,
          edibleFruit: WILD_FRUIT_IDS.has(id),
        });
      }
    }
    return list;
  }, [townState.inventory]);

  const gardenItems = useMemo(() => {
    const cropsAndGoods: { id: string; name: string; qty: number }[] = [];
    const seeds: { id: string; name: string; qty: number }[] = [];
    const supplies: { id: string; name: string; qty: number }[] = [];
    for (const [id, qty] of Object.entries(townState.inventory)) {
      if (qty <= 0) continue;
      if (id.startsWith('ing_') && !WILD_FRUIT_IDS.has(id)) {
        cropsAndGoods.push({ id, name: getItemDisplayName(id), qty });
      } else if (id.startsWith('seed_')) {
        seeds.push({ id, name: getItemDisplayName(id), qty });
      } else if (id.startsWith('item_')) {
        supplies.push({ id, name: getItemDisplayName(id), qty });
      }
    }
    const artisanGoods = ARTISAN_RECIPES.map((a) => ({
      id: a.id,
      name: a.name,
      qty: townState.inventory[a.id] ?? 0,
    })).filter((a) => a.qty > 0);
    return {
      cropsAndGoods,
      artisanGoods,
      seeds,
      supplies,
      mutatedCrops: townState.mutatedCropBasket,
    };
  }, [townState.inventory, townState.mutatedCropBasket]);

  const dishItems = useMemo(() => {
    const list: { id: string; name: string; qty: number; sellPriceXu: number }[] = [];
    for (const recipe of KITCHEN_RECIPES) {
      const qty = townState.dishInventory[recipe.id] ?? 0;
      if (qty > 0) {
        list.push({
          id: recipe.id,
          name: recipe.name,
          qty,
          sellPriceXu: recipe.sellPriceXu,
        });
      }
    }
    for (const [id, qty] of Object.entries(townState.dishInventory)) {
      if (qty <= 0) continue;
      if (KITCHEN_RECIPES.some((r) => r.id === id)) continue;
      const def = getKitchenRecipe(id);
      const soupDef = getMushroomSoupDef(id);
      list.push({
        id,
        name: def?.name ?? soupDef?.name ?? getItemDisplayName(id),
        qty,
        sellPriceXu: def?.sellPriceXu ?? soupDef?.sellPriceXu ?? 20,
      });
    }
    return list;
  }, [townState.dishInventory]);

  const equippedToolId = townState.equippedToolId;
  const equippedStack = equippedToolId ? townState.toolStacks[equippedToolId] : undefined;
  const equippedDef = equippedToolId ? getToolDef(equippedToolId) : null;

  const filteredTools = useMemo(
    () => TOOL_CATALOG.filter((t) => t.category === equipFilter),
    [equipFilter],
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/30 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Túi đồ Đảo Mây"
        className="flex max-h-[min(84dvh,560px)] w-[min(460px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#C99B62] bg-[#FFFDF7] shadow-2xl"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-2 bg-[#D98B48] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
              <Backpack className="h-4.5 w-4.5" />
            </span>
            <h2 className="font-display text-sm font-extrabold">Túi đồ</h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-extrabold text-[#92400E]">
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
              {townState.xuMay} Xu
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng túi đồ"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Primary Tabs: Vật phẩm | Trang bị */}
        <div className="border-b border-[#EFE6D6] bg-[#FAF4E8] px-3 py-2">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#EDE2CF] p-1">
            <button
              type="button"
              onClick={() => onChangeTab('bag')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                activeTab === 'bag'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-sm'
                  : 'text-[#6B5D50] hover:text-[#2D2620]'
              }`}
            >
              <Package className="h-3.5 w-3.5 text-[#D98B48]" />
              <span>Vật phẩm</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('equip')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                activeTab === 'equip'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-sm'
                  : 'text-[#6B5D50] hover:text-[#2D2620]'
              }`}
            >
              <Hammer className="h-3.5 w-3.5 text-[#A14635]" />
              <span>Trang bị</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {activeTab === 'bag' ? (
            <div className="space-y-2.5">
              {/* 2-row 6 category tabs including Sinh vật biển */}
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['gather', 'Thu thập'],
                    ['ingredient', 'Túi vườn'],
                    ['fish', 'Giỏ cá'],
                    ['bug', 'Côn trùng'],
                    ['sea', 'Sinh vật biển'],
                    ['crafted', 'Thành phẩm'],
                  ] as [BagCategoryFilter, string][]
                ).map(([fid, label]) => (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => setBagFilter(fid)}
                    className={`whitespace-nowrap rounded-lg px-1.5 py-1.5 text-center text-[10px] font-bold transition-colors sm:text-[10.5px] ${
                      bagFilter === fid
                        ? fid === 'sea'
                          ? 'bg-[#0E7490] text-white shadow-xs'
                          : 'bg-[#D98B48] text-white shadow-xs'
                        : 'bg-[#F3E9D8] text-[#5A4E43] hover:bg-[#E8DBC6]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {bagFilter === 'fish' ? (
                townState.fishBasket.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD2BD] bg-[#FAF4E8] py-10 text-center">
                    <Fish className="mb-1.5 h-7 w-7 text-[#7FB3C8]" />
                    <p className="text-xs font-bold text-[#7A6350]">
                      Giỏ cá đang trống
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {[...townState.fishBasket].reverse().map((fish) => (
                      <div
                        key={fish.uid}
                        className="flex items-center gap-2 rounded-2xl border border-[#CBE4EE] bg-[#F2FAFD] p-2 shadow-xs"
                      >
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFFDF7]">
                          <Item3DIcon itemId={fish.fishId} className="h-10 w-10" />
                          <span
                            className={`absolute -bottom-1 -right-1 rounded px-1 py-0.5 text-[8.5px] font-extrabold text-white ${
                              fish.rarity === 'rare' ? 'bg-[#D97706]' : 'bg-[#2B82A6]'
                            }`}
                          >
                            {fish.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="truncate text-[11px] font-extrabold text-[#2D2620]">
                            {fish.name}
                          </p>
                          <p className="text-[10px] font-bold tabular-nums text-[#5A4E43]">
                            {fish.weightKg.toFixed(2)} kg
                          </p>
                          <p className="text-[10px] font-extrabold tabular-nums text-[#92400E]">
                            {fish.xuValue} Xu
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : bagFilter === 'bug' ? (
                townState.bugBasket.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBE5D6] bg-[#F2FBF6] py-10 text-center">
                    <Bug className="mb-1.5 h-7 w-7 text-[#6CC59A]" />
                    <p className="text-xs font-bold text-[#3E6B54]">
                      Chưa bắt được côn trùng
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {[...townState.bugBasket].reverse().map((bug) => (
                      <div
                        key={bug.uid}
                        className="flex items-center gap-2 rounded-2xl border border-[#C6E8D4] bg-[#F2FBF6] p-2 shadow-xs"
                      >
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFFDF7]">
                          <Item3DIcon itemId={bug.bugId} className="h-10 w-10" />
                          <span
                            className={`absolute -bottom-1 -right-1 rounded px-1 py-0.5 text-[8.5px] font-extrabold text-white ${
                              bug.rarity === 'rare' ? 'bg-[#D97706]' : 'bg-[#2B7A57]'
                            }`}
                          >
                            {bug.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="truncate text-[11px] font-extrabold text-[#2D2620]">
                            {bug.name}
                          </p>
                          <p className="text-[10px] font-bold tabular-nums text-[#5A4E43]">
                            {bug.weightKg.toFixed(2)} kg
                          </p>
                          <p className="text-[10px] font-extrabold tabular-nums text-[#92400E]">
                            {bug.xuValue} Xu
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : bagFilter === 'sea' ? (
                townState.seaBasket.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#A5F3FC] bg-[#ECFEFF] py-10 text-center">
                    <Waves className="mb-1.5 h-7 w-7 text-[#0891B2]" />
                    <p className="text-xs font-bold text-[#155E75]">
                      Chưa bắt được sinh vật biển nào
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {[...townState.seaBasket].reverse().map((sea) => (
                      <div
                        key={sea.uid}
                        className="flex items-center gap-2 rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-2 shadow-xs"
                      >
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFFDF7]">
                          <Item3DIcon itemId={sea.seaId} className="h-10 w-10" />
                          <span
                            className={`absolute -bottom-1 -right-1 rounded px-1 py-0.5 text-[8.5px] font-extrabold text-white ${
                              sea.rarity === 'rare' ? 'bg-[#D97706]' : 'bg-[#0E7490]'
                            }`}
                          >
                            {sea.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="truncate text-[11px] font-extrabold text-[#2D2620]">
                            {sea.name}
                          </p>
                          <p className="text-[10px] font-bold tabular-nums text-[#5A4E43]">
                            {sea.weightKg.toFixed(2)} kg
                          </p>
                          <p className="text-[10px] font-extrabold tabular-nums text-[#92400E]">
                            {sea.xuValue} Xu
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : bagFilter === 'ingredient' ? (
                gardenItems.mutatedCrops.length === 0 &&
                gardenItems.cropsAndGoods.length === 0 &&
                gardenItems.artisanGoods.length === 0 &&
                gardenItems.seeds.length === 0 &&
                gardenItems.supplies.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD2BD] bg-[#FAF4E8] py-10 text-center">
                    <Sprout className="mb-1.5 h-7 w-7 text-[#6CB86B]" />
                    <p className="text-xs font-bold text-[#7A6350]">
                      Túi vườn hiện đang trống
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {gardenItems.mutatedCrops.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wide text-[#B45309]">
                          Cây đột biến (Bán ở Quầy Bác Tom)
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {[...gardenItems.mutatedCrops].reverse().map((m) => {
                            const def = getCropById(m.cropId);
                            const iconId = def?.harvestItemId ?? m.cropId;
                            const tag =
                              m.variant === 'rainbow'
                                ? 'Cầu vồng'
                                : m.variant === 'gold'
                                  ? 'Vàng'
                                  : 'Khổng lồ';
                            return (
                              <div
                                key={m.uid}
                                className="flex items-center gap-2 rounded-2xl border border-[#F2D199] bg-[#FEF8EB] p-2 shadow-xs"
                              >
                                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFFDF7]">
                                  <Item3DIcon itemId={iconId} className="h-9 w-9" />
                                  <span className="absolute -bottom-1 -right-1 rounded bg-[#D97706] px-1 py-0.5 text-[8px] font-extrabold text-white">
                                    {tag}
                                  </span>
                                </div>
                                <div className="min-w-0 flex-1 text-left">
                                  <p className="truncate text-[10.5px] font-extrabold text-[#2D2620]">
                                    {m.name}
                                  </p>
                                  <p className="text-[9.5px] font-bold tabular-nums text-[#6B5D50]">
                                    {m.weightKg.toFixed(2)} kg · {m.xuValue} Xu
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {gardenItems.cropsAndGoods.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wide text-[#7A6350]">
                          Nông sản • Hoa • Chăn nuôi
                        </p>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                          {gardenItems.cropsAndGoods.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-col items-center rounded-2xl border border-[#DFD2BC] bg-[#FAF4E8] p-2 text-center shadow-xs"
                            >
                              <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFFDF7]">
                                <Item3DIcon itemId={item.id} className="h-12 w-12" />
                                <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
                                  x{item.qty}
                                </span>
                              </div>
                              <span className="mt-1.5 line-clamp-2 text-[10.5px] font-bold leading-tight text-[#2D2620]">
                                {item.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {gardenItems.artisanGoods.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wide text-[#7B4B9E]">
                          Đồ chế biến (Xưởng)
                        </p>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                          {gardenItems.artisanGoods.map((art) => (
                            <div
                              key={art.id}
                              className="flex flex-col items-center rounded-2xl border border-[#DFC9EE] bg-[#F8F3FC] p-2 text-center shadow-xs"
                            >
                              <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFFDF7]">
                                <Item3DIcon itemId={art.id} className="h-12 w-12" />
                                <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
                                  x{art.qty}
                                </span>
                              </div>
                              <span className="mt-1.5 line-clamp-2 text-[10.5px] font-bold leading-tight text-[#2D2620]">
                                {art.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {gardenItems.seeds.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wide text-[#4E7E43]">
                          Hạt giống gieo trồng
                        </p>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                          {gardenItems.seeds.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-col items-center rounded-2xl border border-[#CFE3C7] bg-[#F3F9EF] p-2 text-center shadow-xs"
                            >
                              <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFFDF7]">
                                <Item3DIcon itemId={item.id} className="h-12 w-12" />
                                <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
                                  x{item.qty}
                                </span>
                              </div>
                              <span className="mt-1.5 line-clamp-2 text-[10.5px] font-bold leading-tight text-[#2D2620]">
                                {item.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {gardenItems.supplies.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wide text-[#3E6B42]">
                          Vật tư chăm vườn & chuồng
                        </p>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                          {gardenItems.supplies.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-col items-center rounded-2xl border border-[#CBE0C4] bg-[#EFF7EB] p-2 text-center shadow-xs"
                            >
                              <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFFDF7]">
                                <Item3DIcon itemId={item.id} className="h-12 w-12" />
                                <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
                                  x{item.qty}
                                </span>
                              </div>
                              <span className="mt-1.5 line-clamp-2 text-[10.5px] font-bold leading-tight text-[#2D2620]">
                                {item.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              ) : bagFilter === 'crafted' ? (
                dishItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD2BD] bg-[#FAF4E8] py-10 text-center">
                    <UtensilsCrossed className="mb-1.5 h-7 w-7 text-[#C25E3A]" />
                    <p className="text-xs font-bold text-[#7A6350]">
                      Chưa có món ăn thành phẩm nào
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <p className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wide text-[#A64A2B]">
                        Món ăn Nhà bếp &amp; Súp Nấm
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {dishItems.map((dish) => (
                          <div
                            key={dish.id}
                            className="flex flex-col items-center rounded-2xl border border-[#EBCDBE] bg-[#FDF4EF] p-2 text-center shadow-xs"
                          >
                            <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFFDF7]">
                              <Item3DIcon itemId={dish.id} className="h-12 w-12" />
                              <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
                                x{dish.qty}
                              </span>
                            </div>
                            <span className="mt-1.5 line-clamp-1 text-[10.5px] font-extrabold text-[#2D2620]">
                              {dish.name}
                            </span>
                            <span className="text-[9.5px] font-extrabold tabular-nums text-[#92400E]">
                              Giá trị ~{dish.sellPriceXu} Xu
                            </span>
                            <div className="mt-1.5 flex w-full items-center gap-1">
                              {onHoldDish && (
                                <button
                                  type="button"
                                  onClick={() => onHoldDish(dish.id)}
                                  className="flex flex-1 items-center justify-center gap-0.5 rounded-lg bg-[#469B6C] py-1 text-[9.5px] font-extrabold text-white active:scale-95"
                                >
                                  <Hand className="h-2.5 w-2.5" />
                                  <span>Cầm</span>
                                </button>
                              )}
                              {onEatDish && (
                                <button
                                  type="button"
                                  onClick={() => onEatDish(dish.id)}
                                  className="flex flex-1 items-center justify-center gap-0.5 rounded-lg bg-[#D97706] py-1 text-[9.5px] font-extrabold text-white active:scale-95"
                                >
                                  <UtensilsCrossed className="h-2.5 w-2.5" />
                                  <span>Ăn</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              ) : gatherItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD2BD] bg-[#FAF4E8] py-10 text-center">
                  <Package className="mb-1.5 h-7 w-7 text-[#C0AF98]" />
                  <p className="text-xs font-bold text-[#7A6350]">
                    Chưa có vật phẩm thu thập
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {gatherItems.map((item) => {
                    const isFullFruit =
                      item.edibleFruit && item.qty >= MAX_WILD_FRUIT_STACK;
                    const isFossil =
                      item.id === 'mat_fossil_shell' || item.id === 'mat_fossil_clam';
                    const isHoldingThisFossil = isFossil && heldFossilId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col items-center justify-between rounded-2xl border p-2 text-center shadow-xs ${
                          isFossil
                            ? 'border-[#DFC69B] bg-[#FBF4E4]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8]'
                        }`}
                      >
                        <div className="flex flex-col items-center">
                          <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFFDF7]">
                            <Item3DIcon itemId={item.id} className="h-12 w-12" />
                            <span
                              className={`absolute -bottom-1 -right-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white ${
                                isFullFruit ? 'bg-[#B91C1C]' : 'bg-[#2D2620]'
                              }`}
                            >
                              {item.edibleFruit
                                ? `x${item.qty}/${MAX_WILD_FRUIT_STACK}`
                                : `x${item.qty}`}
                            </span>
                          </div>
                          <span className="mt-1.5 line-clamp-2 text-[10.5px] font-bold leading-tight text-[#2D2620]">
                            {item.name}
                          </span>
                          {isFullFruit && (
                            <span className="mt-0.5 text-[8.5px] font-extrabold text-[#B91C1C]">
                              Đầy x99 — ăn để chứa thêm
                            </span>
                          )}
                          {isFossil && (
                            <span className="mt-0.5 text-[8.5px] font-bold text-[#9A6B2F]">
                              Mua Trứng Sinh Vật
                            </span>
                          )}
                          {item.id === 'item_egg_elixir' && (
                            <span className="mt-0.5 text-[8.5px] font-bold text-[#047857]">
                              +25% cấp Trứng SV
                            </span>
                          )}
                        </div>

                        {item.edibleFruit && onEatFruit && (
                          <button
                            type="button"
                            onClick={() => onEatFruit(item.id)}
                            className="mt-1.5 flex w-full items-center justify-center gap-0.5 rounded-lg bg-[#D97706] py-1 text-[9.5px] font-extrabold text-white active:scale-95"
                          >
                            <UtensilsCrossed className="h-2.5 w-2.5" />
                            <span>Ăn (+5% TL)</span>
                          </button>
                        )}
                        {isFossil && onHoldFossil && (
                          <button
                            type="button"
                            onClick={() =>
                              onHoldFossil(item.id as 'mat_fossil_shell' | 'mat_fossil_clam')
                            }
                            className={`mt-1.5 flex w-full items-center justify-center gap-0.5 rounded-lg py-1 text-[9.5px] font-extrabold text-white active:scale-95 ${
                              isHoldingThisFossil ? 'bg-[#B45309]' : 'bg-[#469B6C]'
                            }`}
                          >
                            <Hand className="h-2.5 w-2.5" />
                            <span>{isHoldingThisFossil ? 'Cất xuống' : 'Cầm 3D'}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Active Equipped Slot */}
              <div className="flex items-center justify-between gap-2.5 rounded-2xl border-2 border-[#E2D3BC] bg-[#F7EFE2] px-3 py-2">
                {equippedDef && equippedStack && equippedStack.count > 0 ? (
                  <>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#DFD2BD] bg-[#FFFDF7]">
                        <Item3DIcon itemId={equippedDef.id} className="h-10 w-10" />
                        <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1 text-[9.5px] font-extrabold text-white">
                          x{equippedStack.count}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#2D2620]">
                          {equippedDef.name}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#DFD2BD]">
                            <div
                              className={`h-full rounded-full transition-all ${
                                equippedStack.currentDurability <= 0
                                  ? 'bg-[#DC2626]'
                                  : 'bg-[#469B6C]'
                              }`}
                              style={{
                                width: `${Math.round(
                                  (equippedStack.currentDurability /
                                    equippedDef.maxDurability) *
                                    100,
                                )}%`,
                              }}
                            />
                          </div>
                          <span
                            className={`text-[10px] font-bold tabular-nums ${
                              equippedStack.currentDurability <= 0
                                ? 'text-[#DC2626]'
                                : 'text-[#5A4E43]'
                            }`}
                          >
                            {equippedStack.currentDurability <= 0
                              ? 'Đã hỏng'
                              : `${
                                  Number.isInteger(equippedStack.currentDurability)
                                    ? equippedStack.currentDurability
                                    : equippedStack.currentDurability.toFixed(1)
                                }/${equippedDef.maxDurability}`}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {isRepairableTool(equippedDef.id) &&
                        equippedStack.currentDurability <= 0 &&
                        onRepairTool && (
                          <button
                            type="button"
                            onClick={() => onRepairTool(equippedDef.id)}
                            className="rounded-xl bg-[#D97706] px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-xs active:scale-95"
                          >
                            Sửa • {TOOL_REPAIR_COST.wood} Gỗ + {TOOL_REPAIR_COST.stone} Đá
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => onEquipTool(null)}
                        className="rounded-xl bg-[#E8DBC6] px-2.5 py-1.5 text-[11px] font-extrabold text-[#4B3F35] hover:bg-[#DFCEB3] active:scale-95"
                      >
                        Cất
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="py-1 text-xs font-bold text-[#7A6350]">
                    Chạm vào công cụ bên dưới để cầm trên tay
                  </p>
                )}
              </div>

              {/* Category Tabs (without 'Tất cả' — player picks a category) */}
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEquipFilter('axe')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                    equipFilter === 'axe'
                      ? 'bg-[#A14635] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Axe className="h-3 w-3" />
                  <span>Rìu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEquipFilter('pickaxe')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                    equipFilter === 'pickaxe'
                      ? 'bg-[#A14635] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Pickaxe className="h-3 w-3" />
                  <span>Cuốc đá</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEquipFilter('hoe')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                    equipFilter === 'hoe'
                      ? 'bg-[#4E9653] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Sprout className="h-3 w-3" />
                  <span>Cuốc vườn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEquipFilter('fishing_rod')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                    equipFilter === 'fishing_rod'
                      ? 'bg-[#2B82A6] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Fish className="h-3 w-3" />
                  <span>Cần câu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEquipFilter('bug_net')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                    equipFilter === 'bug_net'
                      ? 'bg-[#2B7A57] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Bug className="h-3 w-3" />
                  <span>Vợt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEquipFilter('tongs')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                    equipFilter === 'tongs'
                      ? 'bg-[#0E7490] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Scissors className="h-3 w-3" />
                  <span>Kẹp biển</span>
                </button>
              </div>

              {/* Visual Tool Grid */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {filteredTools.map((tool) => {
                  const stack = townState.toolStacks[tool.id];
                  const ownedCount = stack?.count ?? 0;
                  const isOwned = ownedCount > 0;
                  const isBroken = isOwned && stack ? stack.currentDurability <= 0 : false;
                  const canRepair = isOwned && isRepairableTool(tool.id) && isBroken;
                  const isEquipped = equippedToolId === tool.id && isOwned;
                  const durPct =
                    isOwned && stack
                      ? Math.max(
                          0,
                          Math.min(100, (stack.currentDurability / tool.maxDurability) * 100),
                        )
                      : 0;

                  return (
                    <div
                      key={tool.id}
                      onClick={() => {
                        if (!isOwned) return;
                        onEquipTool(isEquipped ? null : tool.id);
                      }}
                      className={`flex flex-col items-center rounded-2xl border-2 p-2 text-center transition-all ${
                        !isOwned
                          ? 'cursor-default border-[#E6DAC6]/70 bg-[#FAF4E8]/60 opacity-65'
                          : isBroken
                            ? 'cursor-pointer border-[#F59E0B] bg-[#FFF8EB]'
                            : isEquipped
                              ? 'cursor-pointer border-[#469B6C] bg-[#E8F6EE] shadow-sm'
                              : 'cursor-pointer border-[#E6DAC6] bg-[#FAF4E8] hover:border-[#C99B62] active:scale-95'
                      }`}
                    >
                      <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFFDF7]">
                        <Item3DIcon
                          itemId={tool.id}
                          className={`h-12 w-12 ${!isOwned ? 'grayscale-[0.35]' : ''}`}
                        />
                        {isOwned && (
                          <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[9.5px] font-extrabold tabular-nums text-white">
                            x{Math.min(MAX_TOOL_STACK, ownedCount)}
                          </span>
                        )}
                      </div>

                      <span className="mt-1.5 max-w-full truncate text-[11px] font-extrabold text-[#2D2620]">
                        {tool.shortName}
                      </span>

                      {!isOwned ? (
                        <span className="mt-1 rounded-md bg-[#E8DBC6] px-1.5 py-0.5 text-[9px] font-bold text-[#6B5D50]">
                          Rèn tại Bruno
                        </span>
                      ) : canRepair && onRepairTool ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRepairTool(tool.id);
                          }}
                          className="mt-1 w-full rounded-lg bg-[#D97706] py-0.5 text-[9.5px] font-extrabold text-white active:scale-95"
                        >
                          Sửa • {TOOL_REPAIR_COST.wood} Gỗ + {TOOL_REPAIR_COST.stone} Đá
                        </button>
                      ) : (
                        <div className="mt-1 w-full">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2D6C3]">
                            <div
                              className={`h-full rounded-full transition-all ${
                                durPct > 35 ? 'bg-[#469B6C]' : 'bg-[#E67E22]'
                              }`}
                              style={{ width: `${durPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

