import React, { useEffect, useState } from 'react';
import {
  Armchair,
  Check,
  Coins,
  Egg,
  Feather,
  Flame,
  Hammer,
  Heart,
  PawPrint,
  Shirt,
  Sparkles,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import {
  BOTTOM_COLOR_SWATCHES,
  BOTTOM_OPTIONS,
  HAT_OPTIONS,
  MOUNT_OPTIONS,
  OutfitConfig,
  PROP_OPTIONS,
  TOP_COLOR_SWATCHES,
  TOP_OPTIONS,
} from '../types/character';
import {
  BLACKSMITH_CATALOG,
  BOTTOM_PRICES,
  EGG_CATALOG,
  HAT_PRICES,
  MAX_TOOL_STACK,
  MOUNT_PRICES,
  PET_CATALOG,
  PET_FOOD_PACK,
  PROP_PRICES,
  RESTAURANT_MENU,
  RestaurantMealDef,
  TOOL_CATALOG,
  TOP_PRICES,
  TOWN_NPC_SPECS,
  TownBuildingId,
  TownPlayerState,
  getItemDisplayName,
} from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';
import { playCraftSound, soundFX } from '../utils/soundEffects';
import { FURNITURE_CATALOG, FURNITURE_CATEGORIES } from '../data/furnitureCatalog';
import { FurnitureCategory } from '../types/furniture';
import { FurnitureSvgPreview } from './FurnitureModal';
import {
  BottomItemIcon,
  HatItemIcon,
  MountItemIcon,
  PropItemIcon,
  TopItemIcon,
} from '../wardrobe/WardrobeItemIcon';

interface ShopNpcModalProps {
  buildingId: TownBuildingId;
  townState: TownPlayerState;
  outfit: OutfitConfig;
  happiness?: number;
  onUpdateTownState: (updater: (prev: TownPlayerState) => TownPlayerState) => void;
  onChangeOutfit: (next: OutfitConfig) => void;
  onAdjustStats: (deltaEnergy: number, deltaHappiness: number) => void;
  onBuyRestaurantMeal?: (meal: RestaurantMealDef) => void;
  onWaveNpc: (id: TownBuildingId) => void;
  onCraftSuccess?: () => void;
  onPetCareSuccess?: () => void;
  onClose: () => void;
}

export const ShopNpcModal: React.FC<ShopNpcModalProps> = ({
  buildingId,
  townState,
  outfit,
  happiness = 100,
  onUpdateTownState,
  onChangeOutfit,
  onAdjustStats,
  onBuyRestaurantMeal,
  onWaveNpc,
  onCraftSuccess,
  onPetCareSuccess,
  onClose,
}) => {
  const spec = TOWN_NPC_SPECS.find((s) => s.id === buildingId) ?? TOWN_NPC_SPECS[0];
  const [feedback, setFeedback] = useState(spec.greeting);
  const [townNameDraft, setTownNameDraft] = useState(townState.townName);
  const [subTab, setSubTab] = useState<string>('tab1');
  const [furnitureCat, setFurnitureCat] = useState<'all' | FurnitureCategory>('all');
  const [warmCooldownUntil, setWarmCooldownUntil] = useState<Record<number, number>>({});
  const [shopNowMs, setShopNowMs] = useState(() => Date.now());

  useEffect(() => {
    setFeedback(spec.greeting);
    setSubTab('tab1');
    setFurnitureCat('all');
    setTownNameDraft(townState.townName);
  }, [buildingId, spec.greeting, townState.townName]);

  useEffect(() => {
    if (buildingId !== 'creatures') return;
    const hasCooldown = Object.values(warmCooldownUntil).some((until) => until > Date.now());
    if (!hasCooldown) return;
    const id = window.setInterval(() => {
      setShopNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, [buildingId, warmCooldownUntil]);

  const spendCoin = (
    cost: number,
    apply: (prev: TownPlayerState) => TownPlayerState,
    successMsg: string,
  ): boolean => {
    if (townState.xuMay < cost) {
      setFeedback(
        `Bạn chưa đủ ${cost} Xu Mây rồi! Hãy bán cá, bọ cho Jacob hoặc nông sản đột biến cho Bác Tom nhé.`,
      );
      return false;
    }
    onUpdateTownState((prev) => {
      if (prev.xuMay < cost) return prev;
      const next = apply(prev);
      return { ...next, xuMay: next.xuMay - cost };
    });
    onWaveNpc(buildingId);
    setFeedback(successMsg);
    return true;
  };



  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/30 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label={`${spec.buildingName} - ${spec.name}`}
        className="flex max-h-[min(88dvh,640px)] w-[min(620px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] bg-[#FFFDF7] shadow-2xl"
        style={{ borderColor: spec.accentColor }}
      >
        {/* Header */}
        <header
          className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-white"
          style={{ backgroundColor: spec.accentColor }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-white/50 text-xs font-extrabold shadow-sm"
              style={{ backgroundColor: spec.furColor, color: '#2D2620' }}
            >
              {spec.name[0]}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-sm font-extrabold leading-tight">
                {spec.buildingName}
              </h2>
              <p className="text-[10.5px] font-semibold leading-snug text-white/90">
                {spec.name} • {spec.roleTitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#92400E] shadow-sm">
              <Coins className="h-3.5 w-3.5 text-[#D97706]" />
              {townState.xuMay} Xu
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa hàng"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* NPC Dialogue Box */}
        <div className="border-b border-[#EFE6D6] bg-[#F7EFE2] px-3.5 py-1.5">
          <p className="min-w-0 text-[11px] font-medium leading-snug text-[#3B3128]">
            “{feedback}”
          </p>
        </div>

        {/* Scrollable Shop Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {/* 1. TÒA THỊ CHÍNH */}
          {buildingId === 'mayor' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-3">
                <label className="mb-1.5 block text-[11px] font-bold text-[#5A4E43]">
                  Tên Thị Trấn Của Bạn
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={24}
                    value={townNameDraft}
                    onChange={(e) => setTownNameDraft(e.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-[#D8CBB6] bg-white px-3 py-1.5 text-xs font-bold text-[#2D2620] outline-none focus:border-[#366886]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = townNameDraft.trim() || 'Thị Trấn Đảo Mây';
                      onUpdateTownState((prev) => ({ ...prev, townName: clean }));
                      onWaveNpc('mayor');
                      setFeedback(`Tuyệt vời! Thị trấn chính thức mang tên "${clean}"!`);
                    }}
                    className="flex items-center gap-1 rounded-xl bg-[#366886] px-3 py-1.5 text-xs font-bold text-white active:scale-95"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Lưu
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#D8E6EE] bg-[#EFF6FA] p-3 text-[11px] font-semibold leading-relaxed text-[#355A70]">
                Tòa Thị Chính hiện chuyên trách quản lý tên thị trấn &amp; danh bạ công trình. Hãy bán cá, bọ cho Jacob hoặc nông sản đột biến cho Bác Tom để kiếm Xu Mây nhé!
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold text-[#6B5D50]">
                  Danh bạ 9 công trình thị trấn ({townState.townName})
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {TOWN_NPC_SPECS.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-[#E6DAC6] bg-[#FAF4E8] p-2 text-center"
                    >
                      <p className="truncate text-[10.5px] font-extrabold text-[#2D2620]">
                        {s.buildingName}
                      </p>
                      <p className="truncate text-[10px] font-semibold text-[#7A6350]">
                        {s.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. XƯỞNG BẢN VẼ MILO */}
          {buildingId === 'blueprint' && (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#A6CDC5] bg-[#F2FAF8] px-4 py-8 text-center">
              <Wrench className="mb-2 h-8 w-8 text-[#437C73]" />
              <h3 className="text-xs font-extrabold text-[#2D2620]">
                Xưởng Bản Vẽ đang nâng cấp
              </h3>
              <p className="mt-1 text-[11px] font-medium leading-relaxed text-[#5A6E69]">
                Milo đang chuẩn bị hệ thống đặt và trang trí đồ nội thất 3D lên Đảo Mây &amp; Thung lũng cho phiên bản sắp tới!
              </p>
            </div>
          )}

          {/* 3. XƯỞNG RÈN BRUNO (Compact 6-resource bar + multi-column Forge & Minerals grids) */}
          {buildingId === 'blacksmith' && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#E6CFC2] bg-[#FAF0E8] p-1.5 sm:grid-cols-6">
                {[
                  { id: 'mat_wood', label: 'Gỗ' },
                  { id: 'mat_stone', label: 'Đá' },
                  { id: 'ore_iron', label: 'Sắt' },
                  { id: 'ore_gold', label: 'Vàng' },
                  { id: 'mat_diamond', label: 'K.Cương' },
                  { id: 'mat_fossil_shell', label: 'Vỏ ốc' },
                ].map((res) => (
                  <div
                    key={res.id}
                    className="flex items-center gap-1 rounded-lg border border-[#EAD7C9] bg-[#FFFDF8] px-1.5 py-1"
                  >
                    <Item3DIcon itemId={res.id} className="h-4 w-4 shrink-0" />
                    <div className="min-w-0 leading-none">
                      <p className="truncate text-[9px] font-bold text-[#6B5D50]">{res.label}</p>
                      <p className="text-[10px] font-extrabold tabular-nums text-[#2D2620]">
                        x{townState.inventory[res.id] ?? 0}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EFE1D4] p-1">
                <button
                  type="button"
                  onClick={() => setSubTab('tab1')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-extrabold transition-colors ${
                    subTab === 'tab1'
                      ? 'bg-[#FFFDF7] text-[#7A3022] shadow-xs'
                      : 'text-[#6B5044] hover:text-[#2D2620]'
                  }`}
                >
                  <Hammer className="h-3 w-3 text-[#A14635]" />
                  <span>Đe Rèn Công Cụ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('tab2')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-extrabold transition-colors ${
                    subTab === 'tab2'
                      ? 'bg-[#FFFDF7] text-[#7A3022] shadow-xs'
                      : 'text-[#6B5044] hover:text-[#2D2620]'
                  }`}
                >
                  <Flame className="h-3 w-3 text-[#EA580C]" />
                  <span>Khoáng Sản</span>
                </button>
              </div>

              {subTab === 'tab1' ? (
                <div className="space-y-1.5">
                  <div className="rounded-xl border border-[#EADBC8] bg-[#FAF4E8] px-2.5 py-1.5 text-[10px] font-semibold text-[#6E5442]">
                    Cần câu &amp; Vợt bắt bọ là trang bị vĩnh viễn mặc định (hỏng có thể sửa tại Túi đồ bằng 2 Gỗ + 2 Đá).
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {TOOL_CATALOG.filter((tool) => tool.craftable !== false).map((tool) => {
                    const stack = townState.toolStacks[tool.id];
                    const ownedCount = stack?.count ?? 0;
                    const isFull = ownedCount >= MAX_TOOL_STACK;
                    const hasAllMats = tool.recipe.every(
                      (req) => (townState.inventory[req.itemId] ?? 0) >= req.qty,
                    );
                    const tierLabel =
                      tool.tier === 'gold'
                        ? 'Vàng'
                        : tool.tier === 'iron'
                          ? 'Sắt'
                          : tool.tier === 'stone'
                            ? 'Đá'
                            : 'Gỗ';
                    const tierBadgeCls =
                      tool.tier === 'gold'
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : tool.tier === 'iron'
                          ? 'bg-[#E2E8F0] text-[#334155]'
                          : tool.tier === 'stone'
                            ? 'bg-[#E7E5E4] text-[#44403C]'
                            : 'bg-[#F5E6D3] text-[#7C4B2C]';

                    return (
                      <div
                        key={tool.id}
                        className="flex flex-col justify-between rounded-xl border border-[#E6D6C6] bg-[#FAF4E8] p-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DFCEBC] bg-[#FFFDF7]">
                              <Item3DIcon itemId={tool.id} className="h-8 w-8" />
                              {ownedCount > 0 && (
                                <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[8.5px] font-extrabold tabular-nums text-white">
                                  x{ownedCount}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-1 text-[11px] font-extrabold text-[#2D2620]">
                                {tool.name}
                              </p>
                              <div className="mt-0.5 flex items-center gap-1">
                                <span className={`rounded px-1.5 py-[1px] text-[9px] font-extrabold ${tierBadgeCls}`}>
                                  {tierLabel}
                                </span>
                                <span className="text-[9.5px] font-bold tabular-nums text-[#2B7A57]">
                                  Bền {tool.maxDurability}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {tool.recipe.map((req) => {
                              const have = townState.inventory[req.itemId] ?? 0;
                              const ok = have >= req.qty;
                              return (
                                <span
                                  key={req.itemId}
                                  className={`rounded border px-1.5 py-[1px] text-[9px] font-bold tabular-nums ${
                                    ok
                                      ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#1E6B43]'
                                      : 'border-[#F2C6C6] bg-[#FDF2F2] text-[#B91C1C]'
                                  }`}
                                >
                                  {getItemDisplayName(req.itemId)} {have}/{req.qty}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!hasAllMats || isFull}
                          onClick={() => {
                            if (!hasAllMats || isFull) return;
                            onUpdateTownState((prev) => {
                              const nextInv = { ...prev.inventory };
                              for (const req of tool.recipe) {
                                nextInv[req.itemId] = Math.max(
                                  0,
                                  (nextInv[req.itemId] ?? 0) - req.qty,
                                );
                              }
                              const curStack = prev.toolStacks[tool.id];
                              const nextCount = Math.min(
                                MAX_TOOL_STACK,
                                (curStack?.count ?? 0) + 1,
                              );
                              return {
                                ...prev,
                                inventory: nextInv,
                                toolStacks: {
                                  ...prev.toolStacks,
                                  [tool.id]: {
                                    count: nextCount,
                                    currentDurability:
                                      curStack && curStack.count > 0
                                        ? curStack.currentDurability
                                        : tool.maxDurability,
                                  },
                                },
                                equippedToolId: prev.equippedToolId ?? tool.id,
                              };
                            });
                            playCraftSound();
                            onWaveNpc('blacksmith');
                            onCraftSuccess?.();
                            setFeedback(
                              `Keng keng! Bruno đã rèn xong ${tool.name} (độ bền ${tool.maxDurability}) cho bạn!`,
                            );
                          }}
                          className={`mt-1.5 w-full rounded-lg py-1 text-[10px] font-extrabold transition-transform ${
                            isFull
                              ? 'bg-[#E5DAC7] text-[#8C7B6B]'
                              : hasAllMats
                                ? 'bg-[#A14635] text-white shadow-xs hover:bg-[#8A392A] active:scale-95'
                                : 'bg-[#E5DAC7] text-[#8C7B6B]'
                          }`}
                        >
                          {isFull ? 'Đầy (x99)' : hasAllMats ? 'Rèn ngay' : 'Thiếu nguyên liệu'}
                        </button>
                      </div>
                    );
                  })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                  {BLACKSMITH_CATALOG.map((item) => {
                    const qty = townState.inventory[item.id] ?? 0;
                    const shortHint =
                      item.id === 'mat_stone'
                        ? 'Rèn đồ Đá & hạt hoa'
                        : item.id === 'ore_iron'
                          ? 'Rèn đồ Sắt'
                          : item.id === 'ore_gold'
                            ? 'Rèn đồ Vàng'
                            : item.id === 'mat_diamond'
                              ? 'Kho báu hang động'
                              : item.id === 'mat_fossil_shell' || item.id === 'mat_fossil_clam'
                                ? 'Cổ vật hang động'
                                : item.id === 'mat_iron'
                                  ? 'Vật liệu xưởng'
                                  : 'Đèn & công trình';
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between rounded-xl border border-[#E6D6C6] bg-[#FAF4E8] p-2 text-center"
                      >
                        <div>
                          <div className="relative mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFCEBC] bg-[#FFFDF7]">
                            <Item3DIcon itemId={item.id} className="h-8 w-8" />
                            {qty > 0 && (
                              <span className="absolute -top-1 -right-1 rounded bg-[#2D2620] px-1 text-[8.5px] font-extrabold tabular-nums text-white">
                                x{qty}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-1 text-[10.5px] font-extrabold text-[#2D2620]">
                            {item.name}
                          </p>
                          <p className="line-clamp-1 text-[9px] font-semibold text-[#7A4B35]">
                            {shortHint}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(item.deferred)}
                          onClick={() => {
                            if (item.deferred) return;
                            spendCoin(
                              item.priceXu,
                              (prev) => ({
                                ...prev,
                                inventory: {
                                  ...prev.inventory,
                                  [item.id]: (prev.inventory[item.id] ?? 0) + 1,
                                },
                              }),
                              `Đã mua 1 ${item.name} với giá ${item.priceXu} Xu!`,
                            );
                          }}
                          className={`mt-1.5 w-full rounded-lg py-1 text-[10px] font-extrabold shadow-xs ${
                            item.deferred
                              ? 'cursor-not-allowed bg-[#E5DAC7] text-[#8C7B6B]'
                              : 'bg-[#A14635] text-white hover:bg-[#8A392A] active:scale-95'
                          }`}
                        >
                          {item.deferred ? 'Tạm gác' : `${item.priceXu} Xu`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. QUÁN ĂN COCO */}
          {buildingId === 'restaurant' && (
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-[#F3D1C6] bg-[#FFF4F0] px-3 py-2 text-[11px] font-bold leading-snug text-[#8F352E]">
                Đặc sản riêng của Quán Coco: mua xong nhân vật cầm trên tay ngay để thưởng thức hồi Thể lực &amp; Vui vẻ, không cất vào túi!
              </div>

              {RESTAURANT_MENU.map((meal) => (
                <div
                  key={meal.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#E5D7C3] bg-[#FFFDF7]">
                      <Item3DIcon itemId={meal.id} className="h-10 w-10" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1 text-xs font-extrabold text-[#2D2620]">
                        <Utensils className="h-3.5 w-3.5 shrink-0 text-[#B84A4A]" />
                        <span className="truncate">{meal.name}</span>
                      </p>
                      <p className="text-[10.5px] leading-snug text-[#6B5D50]">
                        {meal.desc}
                      </p>
                      <p className="mt-0.5 text-[10.5px] font-bold text-[#3E8E63]">
                        +{meal.energyGain}% Thể lực • +{meal.happinessGain}% Vui vẻ
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        spendCoin(
                          meal.priceXu,
                          (prev) => prev,
                          `Coco vừa gói nóng ${meal.name} (-${meal.priceXu} Xu)!`,
                        )
                      ) {
                        onBuyRestaurantMeal?.(meal);
                        onClose();
                      }
                    }}
                    className="shrink-0 rounded-xl bg-[#B84A4A] px-3 py-2 text-[11px] font-extrabold text-white shadow-xs hover:bg-[#9B3B3B] active:scale-95"
                  >
                    Mua • {meal.priceXu} Xu
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 5. TIỆM TẠP HÓA PIP (Bán toàn bộ nội thất nhà theo bảng giá cân bằng) */}
          {buildingId === 'grocery' && (
            <div className="space-y-2">
              <div className="rounded-xl border border-[#EDD7BD] bg-[#FFF5EB] px-3 py-1.5 text-[10.5px] font-semibold text-[#8A4F22]">
                Pip chỉ bán nội thất trang trí — Gỗ, Đá, Quặng &amp; Trái cây không bán tại cửa hàng.
              </div>

              <div className="flex flex-wrap items-center gap-1 pb-0.5">
                {FURNITURE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setFurnitureCat(cat.key);
                    }}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                      furnitureCat === cat.key
                        ? 'bg-[#6F4E37] text-amber-50'
                        : 'bg-[#F3E9D8] text-[#5A4E43] hover:bg-[#E7D8BE]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5 md:grid-cols-6">
                {FURNITURE_CATALOG.filter(
                  (item) => furnitureCat === 'all' || item.category === furnitureCat,
                ).map((item) => {
                  const storedQty = townState.furnitureInventory?.[item.id] ?? 0;
                  const placedQty = (townState.placedFurniture ?? []).filter(
                    (p) => p.catalogId === item.id,
                  ).length;
                  const ownedTotal = storedQty + placedQty;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between rounded-xl border border-[#E6DAC6] bg-[#FAF4E8] p-1.5"
                    >
                      <div className="relative flex h-12 items-center justify-center overflow-hidden rounded-lg bg-[#FFFDF7]">
                        <div className="scale-[0.72] transform">
                          <FurnitureSvgPreview item={item} />
                        </div>
                        {ownedTotal > 0 && (
                          <span className="absolute top-0.5 right-0.5 rounded bg-[#E7F3EC] px-1 py-[1px] text-[8.5px] font-extrabold text-[#2B6E4A]">
                            x{ownedTotal}
                          </span>
                        )}
                      </div>
                      <div className="mt-1">
                        <p className="line-clamp-2 min-h-[24px] text-[9.5px] font-extrabold leading-tight text-[#2D2620]">
                          {item.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              spendCoin(
                                item.price,
                                (prev) => ({
                                  ...prev,
                                  furnitureInventory: {
                                    ...(prev.furnitureInventory ?? {}),
                                    [item.id]:
                                      (prev.furnitureInventory?.[item.id] ?? 0) + 1,
                                  },
                                }),
                                `Quạc quạc! Đã mua ${item.name} (${item.price} Xu). Vào nhà ở Thung Lũng mở Tủ Nội Thất để đặt nhé!`,
                              )
                            ) {
                              playCraftSound();
                            }
                          }}
                          className="mt-1 flex w-full items-center justify-center gap-0.5 rounded-lg bg-[#D67A38] py-1 text-[9.5px] font-extrabold text-white shadow-xs hover:bg-[#BE682B] active:scale-95"
                        >
                          <Armchair className="h-2.5 w-2.5" />
                          <span>{item.price} Xu</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. TIỆM PHỤ KIỆN */}
          {buildingId === 'accessories' && (
            <div className="space-y-2.5">
              <div>
                <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#5A4E43]">
                  <Sparkles className="h-3.5 w-3.5 text-[#18181B]" />
                  Thú cưỡi
                </p>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                  {MOUNT_OPTIONS.filter((m) => m.id !== 'none').map((mount) => {
                    const unlocked = (townState.unlockedMounts ?? ['none']).includes(mount.id);
                    const equipped = (outfit.mount ?? 'none') === mount.id;
                    const price = MOUNT_PRICES[mount.id] ?? 240;
                    return (
                      <button
                        key={mount.id}
                        type="button"
                        onClick={() => {
                          if (unlocked) {
                            if (!equipped && happiness <= 0) {
                              setFeedback(
                                'Vui vẻ đang ở 0%! Hãy hồi phục Vui vẻ trước khi cưỡi thú cưỡi.',
                              );
                              return;
                            }
                            onChangeOutfit({ ...outfit, mount: equipped ? 'none' : mount.id });
                            onWaveNpc('accessories');
                            setFeedback(
                              equipped
                                ? `Đã cất ${mount.label}.`
                                : `Đã trang bị ${mount.label}!`,
                            );
                          } else if (
                            spendCoin(
                              price,
                              (prev) => ({
                                ...prev,
                                unlockedMounts: Array.from(
                                  new Set([...(prev.unlockedMounts ?? ['none']), mount.id]),
                                ),
                              }),
                              happiness <= 0
                                ? `Đã mua ${mount.label} (-${price} Xu)! Vui vẻ đang ở 0%, hãy hồi phục Vui vẻ để cưỡi nhé.`
                                : `Đã mua & trang bị ${mount.label} (-${price} Xu)!`,
                            )
                          ) {
                            if (happiness > 0) {
                              onChangeOutfit({ ...outfit, mount: mount.id });
                            }
                          }
                        }}
                        className={`relative flex flex-col items-center justify-between rounded-xl border p-1.5 text-center transition-colors active:scale-95 ${
                          equipped
                            ? 'border-[#18181B] bg-[#F4F4F5] text-[#18181B]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        {mount.tier && (
                          <span className="absolute right-1.5 top-1.5 rounded bg-[#18181B] px-1.5 py-[1px] text-[9px] font-black leading-tight text-white">
                            {mount.tier}
                          </span>
                        )}
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                          <MountItemIcon id={mount.id} />
                        </div>
                        <span className="mt-1 line-clamp-1 w-full text-[10px] font-extrabold">
                          {mount.label}
                        </span>
                        <span
                          className={`mt-1 w-full rounded-md py-0.5 text-[9.5px] font-extrabold text-white ${
                            equipped
                              ? 'bg-[#18181B]'
                              : unlocked
                                ? happiness <= 0
                                  ? 'bg-[#9CA3AF]'
                                  : 'bg-[#469B6C]'
                                : 'bg-[#D97706]'
                          }`}
                        >
                          {equipped
                            ? 'Đang dùng'
                            : unlocked
                              ? happiness <= 0
                                ? 'Vui vẻ 0%'
                                : 'Cưỡi'
                              : `${price} Xu`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#5A4E43]">
                  <Sparkles className="h-3.5 w-3.5 text-[#6770BA]" />
                  Phụ kiện cầm tay &amp; Ba lô
                </p>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                  {PROP_OPTIONS.filter((p) => p.id !== 'none').map((prop) => {
                    const unlocked = townState.unlockedProps.includes(prop.id);
                    const equipped = outfit.prop === prop.id;
                    const price = PROP_PRICES[prop.id] ?? 50;
                    return (
                      <button
                        key={prop.id}
                        type="button"
                        onClick={() => {
                          if (unlocked) {
                            onChangeOutfit({ ...outfit, prop: equipped ? 'none' : prop.id });
                            setFeedback(
                              equipped
                                ? `Đã cất ${prop.label} vào tủ đồ.`
                                : `Xinh quá! Bạn đang mang ${prop.label}!`,
                            );
                          } else {
                            if (
                              spendCoin(
                                price,
                                (prev) => ({
                                  ...prev,
                                  unlockedProps: [...prev.unlockedProps, prop.id],
                                }),
                                `Đã mua & trang bị ${prop.label} (-${price} Xu)!`,
                              )
                            ) {
                              onChangeOutfit({ ...outfit, prop: prop.id });
                            }
                          }
                        }}
                        className={`flex flex-col items-center justify-between rounded-xl border p-1.5 text-center transition-colors active:scale-95 ${
                          equipped
                            ? 'border-[#6770BA] bg-[#E8EAFA] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                          <PropItemIcon id={prop.id} />
                        </div>
                        <span className="mt-1 line-clamp-1 w-full text-[10px] font-extrabold">
                          {prop.label}
                        </span>
                        <span
                          className={`mt-1 w-full rounded-md py-0.5 text-[9.5px] font-extrabold text-white ${
                            equipped
                              ? 'bg-[#6770BA]'
                              : unlocked
                                ? 'bg-[#469B6C]'
                                : 'bg-[#D97706]'
                          }`}
                        >
                          {equipped ? 'Đang dùng' : unlocked ? 'Đeo' : `${price} Xu`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold text-[#5A4E43]">Mũ Xinh</p>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                  {HAT_OPTIONS.filter((h) => h.id !== 'none').map((hat) => {
                    const unlocked = townState.unlockedHats.includes(hat.id);
                    const equipped = outfit.hat === hat.id;
                    const price = HAT_PRICES[hat.id] ?? 45;
                    return (
                      <button
                        key={hat.id}
                        type="button"
                        onClick={() => {
                          if (unlocked) {
                            onChangeOutfit({ ...outfit, hat: equipped ? 'none' : hat.id });
                            onWaveNpc('accessories');
                            setFeedback(`Đã đổi sang ${equipped ? 'không đội mũ' : hat.label}!`);
                          } else if (
                            spendCoin(
                              price,
                              (prev) => ({
                                ...prev,
                                unlockedHats: Array.from(new Set([...prev.unlockedHats, hat.id])),
                              }),
                              `Lily đã gói ${hat.label} cho bạn (-${price} Xu)!`,
                            )
                          ) {
                            onChangeOutfit({ ...outfit, hat: hat.id });
                          }
                        }}
                        className={`flex flex-col items-center justify-between rounded-xl border p-1.5 text-center transition-colors active:scale-95 ${
                          equipped
                            ? 'border-[#6770BA] bg-[#E8EAFA] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                          <HatItemIcon id={hat.id} />
                        </div>
                        <span className="mt-1 line-clamp-1 w-full text-[10px] font-extrabold">
                          {hat.label}
                        </span>
                        <span
                          className={`mt-1 w-full rounded-md py-0.5 text-[9.5px] font-extrabold text-white ${
                            equipped
                              ? 'bg-[#6770BA]'
                              : unlocked
                                ? 'bg-[#469B6C]'
                                : 'bg-[#D97706]'
                          }`}
                        >
                          {equipped ? 'Đang đội' : unlocked ? 'Đội' : `${price} Xu`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 7. TIỆM THỜI TRANG */}
          {buildingId === 'fashion' && (
            <div className="space-y-2.5">
              <div>
                <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#5A4E43]">
                  <Shirt className="h-3.5 w-3.5 text-[#9E4770]" />
                  Kiểu Áo
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {TOP_OPTIONS.map((opt) => {
                    const unlocked = townState.unlockedTops.includes(opt.id);
                    const equipped = outfit.top === opt.id;
                    const price = TOP_PRICES[opt.id] ?? 60;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (equipped) return;
                          if (unlocked || price <= 0) {
                            onChangeOutfit({ ...outfit, top: opt.id });
                            onWaveNpc('fashion');
                            setFeedback(`Bạn đang mặc ${opt.label}!`);
                          } else if (
                            spendCoin(
                              price,
                              (prev) => ({
                                ...prev,
                                unlockedTops: Array.from(new Set([...prev.unlockedTops, opt.id])),
                              }),
                              `Tuyệt đẹp! Chloe đã may cho bạn ${opt.label} (-${price} Xu)!`,
                            )
                          ) {
                            onChangeOutfit({ ...outfit, top: opt.id });
                          }
                        }}
                        className={`flex flex-col items-center justify-between rounded-xl border p-1.5 text-center active:scale-95 ${
                          equipped
                            ? 'border-[#9E4770] bg-[#FCE7F3] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                          <TopItemIcon id={opt.id} color={outfit.topColor} />
                        </div>
                        <span className="mt-1 line-clamp-1 w-full text-[10px] font-extrabold">
                          {opt.label}
                        </span>
                        <span
                          className={`mt-1 w-full rounded-md py-0.5 text-[9.5px] font-extrabold text-white ${
                            equipped
                              ? 'bg-[#9E4770]'
                              : unlocked || price <= 0
                                ? 'bg-[#469B6C]'
                                : 'bg-[#D97706]'
                          }`}
                        >
                          {equipped ? 'Đang mặc' : unlocked || price <= 0 ? 'Mặc' : `${price} Xu`}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 flex items-center justify-between rounded-xl bg-[#FAF4E8] px-2.5 py-1.5">
                  <span className="text-[10.5px] font-bold text-[#5A4E43]">Màu áo (Miễn phí)</span>
                  <div className="flex gap-1.5">
                    {TOP_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.color}
                        type="button"
                        aria-label={sw.label}
                        onClick={() => onChangeOutfit({ ...outfit, topColor: sw.color })}
                        className={`h-5 w-5 rounded-full border-2 ${
                          outfit.topColor === sw.color ? 'scale-110 border-[#2D2620]' : 'border-white'
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold text-[#5A4E43]">Quần &amp; Váy</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {BOTTOM_OPTIONS.map((opt) => {
                    const unlocked = townState.unlockedBottoms.includes(opt.id);
                    const equipped = outfit.bottom === opt.id;
                    const price = BOTTOM_PRICES[opt.id] ?? 55;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (equipped) return;
                          if (unlocked || price <= 0) {
                            onChangeOutfit({ ...outfit, bottom: opt.id });
                            onWaveNpc('fashion');
                            setFeedback(`Đã đổi sang ${opt.label}!`);
                          } else if (
                            spendCoin(
                              price,
                              (prev) => ({
                                ...prev,
                                unlockedBottoms: Array.from(
                                  new Set([...prev.unlockedBottoms, opt.id]),
                                ),
                              }),
                              `Đã mua & đổi sang ${opt.label} (-${price} Xu)!`,
                            )
                          ) {
                            onChangeOutfit({ ...outfit, bottom: opt.id });
                          }
                        }}
                        className={`flex flex-col items-center justify-between rounded-xl border p-1.5 text-center active:scale-95 ${
                          equipped
                            ? 'border-[#9E4770] bg-[#FCE7F3] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                          <BottomItemIcon id={opt.id} color={outfit.bottomColor} />
                        </div>
                        <span className="mt-1 line-clamp-1 w-full text-[10px] font-extrabold">
                          {opt.label}
                        </span>
                        <span
                          className={`mt-1 w-full rounded-md py-0.5 text-[9.5px] font-extrabold text-white ${
                            equipped
                              ? 'bg-[#9E4770]'
                              : unlocked || price <= 0
                                ? 'bg-[#469B6C]'
                                : 'bg-[#D97706]'
                          }`}
                        >
                          {equipped ? 'Đang mặc' : unlocked || price <= 0 ? 'Mặc' : `${price} Xu`}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 flex items-center justify-between rounded-xl bg-[#FAF4E8] px-2.5 py-1.5">
                  <span className="text-[10.5px] font-bold text-[#5A4E43]">Màu quần / váy</span>
                  <div className="flex gap-1.5">
                    {BOTTOM_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.color}
                        type="button"
                        aria-label={sw.label}
                        onClick={() => onChangeOutfit({ ...outfit, bottomColor: sw.color })}
                        className={`h-5 w-5 rounded-full border-2 ${
                          outfit.bottomColor === sw.color ? 'scale-110 border-[#2D2620]' : 'border-white'
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. CỬA HÀNG THÚ CƯNG */}
          {buildingId === 'pets' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EFE5D4] p-1">
                <button
                  type="button"
                  onClick={() => setSubTab('tab1')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-bold transition-colors ${
                    subTab === 'tab1'
                      ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                      : 'text-[#6B5D50] hover:text-[#2D2620]'
                  }`}
                >
                  <PawPrint className="h-3 w-3 text-[#EC4899]" />
                  <span>Pet thường</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('tab2')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-bold transition-colors ${
                    subTab === 'tab2'
                      ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                      : 'text-[#6B5D50] hover:text-[#2D2620]'
                  }`}
                >
                  <Feather className="h-3 w-3 text-[#38BDF8]" />
                  <span>Pet bay</span>
                </button>
              </div>

              {subTab === 'tab1' ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] p-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F9A8D4] bg-[#FFFDF7]">
                        <Item3DIcon itemId="item_pet_food" className="h-9 w-9" />
                        {(townState.inventory.item_pet_food ?? 0) > 0 && (
                          <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[9px] font-extrabold tabular-nums text-white">
                            x{townState.inventory.item_pet_food}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-[#2D2620]">
                          Bánh Thưởng Pet (x3)
                        </p>
                        <p className="text-[10px] font-semibold text-[#7A4B63]">
                          Cho thú cưng ăn khi chạm vào bé
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        spendCoin(
                          PET_FOOD_PACK.priceXu,
                          (prev) => ({
                            ...prev,
                            inventory: {
                              ...prev.inventory,
                              item_pet_food:
                                (prev.inventory.item_pet_food ?? 0) + PET_FOOD_PACK.qty,
                            },
                          }),
                          `Ollie gửi bạn ${PET_FOOD_PACK.qty} Bánh Thưởng Pet thơm ngon (-${PET_FOOD_PACK.priceXu} Xu)!`,
                        )
                      }
                      className="shrink-0 rounded-xl bg-[#EC4899] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                    >
                      Mua • {PET_FOOD_PACK.priceXu} Xu
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {PET_CATALOG.filter((p) => p.category === 'ground').map((pet) => {
                      const adopted = townState.adoptedPets.includes(pet.id);
                      const active = townState.activePetId === pet.id;
                      return (
                        <div
                          key={pet.id}
                          className={`relative flex flex-col items-center justify-between rounded-2xl border p-2 text-center ${
                            active
                              ? 'border-[#56B48F] bg-[#E8F6EE]'
                              : 'border-[#E6DAC6] bg-[#FAF4E8]'
                          }`}
                        >
                          {adopted && (
                            <button
                              type="button"
                              title="Vuốt ve (+5% Vui vẻ)"
                              aria-label={`Vuốt ve ${pet.name}`}
                              onClick={() => {
                                onAdjustStats(0, 5);
                                onWaveNpc('pets');
                                onPetCareSuccess?.();
                                setFeedback(`Bé ${pet.name} vẫy đuôi thích thú! (+5% Vui vẻ)`);
                              }}
                              className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#FCE7F3] text-[#EC4899] active:scale-90"
                            >
                              <Heart className="h-2.5 w-2.5 fill-current" />
                            </button>
                          )}

                          <div className="mt-0.5 flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DAC7] bg-[#FFFDF7]">
                            <svg viewBox="0 0 36 36" className="h-9 w-9">
                              <circle cx="9.5" cy="11" r="6" fill={pet.color} stroke="#D5C8B5" strokeWidth="1" />
                              <circle cx="26.5" cy="11" r="6" fill={pet.color} stroke="#D5C8B5" strokeWidth="1" />
                              <circle cx="9.8" cy="11.2" r="3.4" fill="#F9B4CA" />
                              <circle cx="26.2" cy="11.2" r="3.4" fill="#F9B4CA" />
                              <ellipse cx="18" cy="21" rx="9.2" ry="7.8" fill={pet.color} stroke="#D5C8B5" strokeWidth="1" />
                              <circle cx="14.5" cy="19.5" r="1.4" fill="#1F1613" />
                              <circle cx="21.5" cy="19.5" r="1.4" fill="#1F1613" />
                              <ellipse cx="18" cy="22.8" rx="1.8" ry="1.3" fill="#F4729B" />
                            </svg>
                          </div>

                          <p className="mt-1 line-clamp-1 w-full text-[10.5px] font-extrabold text-[#2D2620]">
                            {pet.name}
                          </p>
                          <p className="line-clamp-1 w-full text-[9px] font-medium text-[#7A6A5B]">
                            {pet.speciesLabel}
                          </p>

                          {!adopted ? (
                            <button
                              type="button"
                              onClick={() =>
                                spendCoin(
                                  pet.priceXu,
                                  (prev) => ({
                                    ...prev,
                                    adoptedPets: [...prev.adoptedPets, pet.id],
                                    activePetId: pet.id,
                                  }),
                                  `Hoan hô! Bé ${pet.name} (${pet.speciesLabel}) đã trở thành bạn đồng hành của bạn (-${pet.priceXu} Xu)!`,
                                )
                              }
                              className="mt-1.5 w-full rounded-xl bg-[#56B48F] py-1 text-[10px] font-extrabold text-white active:scale-95"
                            >
                              {pet.priceXu === 0 ? 'Miễn phí' : `${pet.priceXu} Xu`}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateTownState((prev) => ({
                                  ...prev,
                                  activePetId: active ? null : pet.id,
                                }));
                                setFeedback(
                                  active
                                    ? `Bé ${pet.name} đang nghỉ ngơi tại cửa hàng.`
                                    : `Đã chọn ${pet.name} làm thú cưng đồng hành!`,
                                );
                              }}
                              className={`mt-1.5 w-full rounded-xl py-1 text-[10px] font-extrabold active:scale-95 ${
                                active
                                  ? 'bg-[#2D2620] text-white'
                                  : 'border border-[#56B48F] bg-white text-[#2F7D5E]'
                              }`}
                            >
                              {active ? 'Đang chọn' : 'Chọn'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#CBE2EC] bg-[#F2FAFD] px-3 py-6 text-center">
                  <Feather className="mb-1.5 h-6 w-6 text-[#38BDF8]" />
                  <p className="text-[11px] font-extrabold text-[#23546B]">
                    Pet bay sắp ra mắt
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#5B7A8C]">
                    Các loài thú cưng bay sẽ được cập nhật ở phiên bản tới!
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 9. CỬA HÀNG SINH VẬT (TRỨNG & LỒNG ẤP) */}
          {buildingId === 'creatures' && (
            <div className="space-y-3">
              {/* Incubator Slots */}
              <div className="rounded-2xl border border-[#BFE6E8] bg-[#EFFBFC] p-2.5">
                <p className="mb-2 flex items-center justify-between text-[11px] font-extrabold text-[#1E5E61]">
                  <span className="flex items-center gap-1">
                    <Egg className="h-3.5 w-3.5 text-[#36979B]" />
                    Lồng Ấp Sinh Vật ({townState.incubatorSlots.length}/3)
                  </span>
                  <span className="text-[10px] font-semibold">Tự nở dần theo thời gian</span>
                </p>
                {townState.incubatorSlots.length === 0 ? (
                  <p className="py-2 text-center text-[11px] text-[#4E7A7D]">
                    Chưa có trứng nào trong lồng ấp. Hãy mua trứng bên dưới!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {townState.incubatorSlots.map((slot) => {
                      const eggDef = EGG_CATALOG.find((e) => e.id === slot.eggTypeId);
                      if (!eggDef) return null;
                      const ready = slot.progress >= 100;
                      return (
                        <div
                          key={slot.slotId}
                          className="rounded-xl border border-[#CBEBEC] bg-white p-2"
                        >
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#2D2620]">
                              {eggDef.eggName}
                            </span>
                            <span className="text-[10.5px] font-bold text-[#36979B]">
                              {Math.min(100, Math.round(slot.progress))}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2F3F4]">
                            <div
                              className="h-full rounded-full bg-[#36979B] transition-all duration-300"
                              style={{ width: `${Math.min(100, slot.progress)}%` }}
                            />
                          </div>
                          <div className="mt-1.5 flex justify-end gap-1.5">
                            {!ready ? (
                              (() => {
                                const remWarmSec = Math.max(
                                  0,
                                  Math.ceil(((warmCooldownUntil[slot.slotId] ?? 0) - shopNowMs) / 1000),
                                );
                                const cooling = remWarmSec > 0;
                                return (
                                  <button
                                    type="button"
                                    disabled={cooling}
                                    onClick={() => {
                                      if (cooling) return;
                                      const now = Date.now();
                                      setShopNowMs(now);
                                      setWarmCooldownUntil((prev) => ({
                                        ...prev,
                                        [slot.slotId]: now + 15_000,
                                      }));
                                      onUpdateTownState((prev) => ({
                                        ...prev,
                                        incubatorSlots: prev.incubatorSlots.map((s) =>
                                          s.slotId === slot.slotId
                                            ? { ...s, progress: Math.min(100, s.progress + 12) }
                                            : s,
                                        ),
                                      }));
                                      setFeedback('Bạn đã truyền hơi ấm cho quả trứng (+12%)!');
                                    }}
                                    className={`rounded-lg px-2.5 py-1 text-[10.5px] font-extrabold ${
                                      cooling
                                        ? 'cursor-not-allowed bg-[#E5E7EB] text-[#6B7280]'
                                        : 'bg-[#E0F2FE] text-[#0369A1] active:scale-95'
                                    }`}
                                  >
                                    {cooling ? `Chờ ủ (${remWarmSec}s)` : 'Ủ ấm (+12%)'}
                                  </button>
                                );
                              })()
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateTownState((prev) => ({
                                    ...prev,
                                    incubatorSlots: prev.incubatorSlots.filter(
                                      (s) => s.slotId !== slot.slotId,
                                    ),
                                    hatchedCreatures: {
                                      ...prev.hatchedCreatures,
                                      [eggDef.creatureName]:
                                        (prev.hatchedCreatures[eggDef.creatureName] ?? 0) + 1,
                                    },
                                  }));
                                  onAdjustStats(0, 12);
                                  onWaveNpc('creatures');
                                  setFeedback(
                                    `Kỳ diệu quá! Quả trứng nở ra bé "${eggDef.creatureName}" (${eggDef.rarityLabel})! (+12% Vui vẻ)`,
                                  );
                                }}
                                className="rounded-lg bg-[#10B981] px-3 py-1 text-[11px] font-extrabold text-white active:scale-95"
                              >
                                Nở trứng ngay!
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Buy Mystery Eggs */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {EGG_CATALOG.map((egg) => (
                  <div
                    key={egg.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2.5 text-center"
                  >
                    <div>
                      <div
                        className="mx-auto mb-1.5 flex h-10 w-8 items-center justify-center rounded-[50%_50%_46%_46%] border-2 border-[#36979B]/30 shadow-inner"
                        style={{ backgroundColor: egg.eggColor }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: egg.spotColor }}
                        />
                      </div>
                      <p className="text-[11px] font-extrabold text-[#2D2620]">
                        {egg.eggName}
                      </p>
                      <p className="text-[10px] font-semibold text-[#6B5D50]">
                        {egg.rarityLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (townState.incubatorSlots.length >= 3) {
                          setFeedback('Lồng ấp đã đầy (tối đa 3 trứng)! Hãy ấp nở bớt rồi mua thêm nhé.');
                          return;
                        }
                        spendCoin(
                          egg.priceXu,
                          (prev) => ({
                            ...prev,
                            incubatorSlots: [
                              ...prev.incubatorSlots,
                              {
                                slotId: Date.now() + Math.floor(Math.random() * 1000),
                                eggTypeId: egg.id,
                                progress: 10,
                              },
                            ],
                          }),
                          `Đã đặt ${egg.eggName} vào lồng ấp (-${egg.priceXu} Xu)! Chạm "Ủ ấm" hoặc chờ một lát nhé.`,
                        );
                      }}
                      className="mt-2 w-full rounded-xl bg-[#36979B] py-1.5 text-[10.5px] font-extrabold text-white active:scale-95"
                    >
                      Mua • {egg.priceXu} Xu
                    </button>
                  </div>
                ))}
              </div>

              {/* Hatched Collection */}
              {Object.keys(townState.hatchedCreatures).length > 0 && (
                <div className="rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2.5">
                  <p className="mb-1.5 text-[11px] font-extrabold text-[#2D2620]">
                    Bộ sưu tập Sinh vật đã nở
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(townState.hatchedCreatures).map(([name, cnt]) => (
                      <span
                        key={name}
                        className="rounded-xl bg-[#D1FAE5] px-2.5 py-1 text-[10.5px] font-bold text-[#065F46]"
                      >
                        {name} x{cnt}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
