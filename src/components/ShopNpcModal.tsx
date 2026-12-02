import React, { useEffect, useState } from 'react';
import {
  Armchair,
  Bug,
  Check,
  Coins,
  Egg,
  Feather,
  Fish,
  Flame,
  Gift,
  Hammer,
  Heart,
  PawPrint,
  ShieldCheck,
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
  OutfitConfig,
  PROP_OPTIONS,
  TOP_COLOR_SWATCHES,
  TOP_OPTIONS,
} from '../types/character';
import {
  BLACKSMITH_CATALOG,
  EGG_CATALOG,
  MAX_TOOL_STACK,
  PET_CATALOG,
  RESTAURANT_MENU,
  RestaurantMealDef,
  TOOL_CATALOG,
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

interface ShopNpcModalProps {
  buildingId: TownBuildingId;
  townState: TownPlayerState;
  outfit: OutfitConfig;
  onUpdateTownState: (updater: (prev: TownPlayerState) => TownPlayerState) => void;
  onChangeOutfit: (next: OutfitConfig) => void;
  onAdjustStats: (deltaEnergy: number, deltaHappiness: number) => void;
  onBuyRestaurantMeal?: (meal: RestaurantMealDef) => void;
  onWaveNpc: (id: TownBuildingId) => void;
  onClose: () => void;
}

export const ShopNpcModal: React.FC<ShopNpcModalProps> = ({
  buildingId,
  townState,
  outfit,
  onUpdateTownState,
  onChangeOutfit,
  onAdjustStats,
  onBuyRestaurantMeal,
  onWaveNpc,
  onClose,
}) => {
  const spec = TOWN_NPC_SPECS.find((s) => s.id === buildingId) ?? TOWN_NPC_SPECS[0];
  const [feedback, setFeedback] = useState(spec.greeting);
  const [townNameDraft, setTownNameDraft] = useState(townState.townName);
  const [subTab, setSubTab] = useState<string>('tab1');
  const [furnitureCat, setFurnitureCat] = useState<'all' | FurnitureCategory>('all');

  useEffect(() => {
    setFeedback(spec.greeting);
    setSubTab('tab1');
    setFurnitureCat('all');
    setTownNameDraft(townState.townName);
  }, [buildingId, spec.greeting, townState.townName]);

  const spendCoin = (
    cost: number,
    apply: (prev: TownPlayerState) => TownPlayerState,
    successMsg: string,
  ): boolean => {
    if (townState.xuMay < cost) {
      setFeedback('Bạn chưa đủ Xu Mây rồi! Ghé Tòa Thị Chính nhận quà hoặc bán cá, bọ, đồ thu hái nhé.');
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

  const todayKey = new Date().toISOString().slice(0, 10);
  const claimedDaily = townState.lastDailyGiftDate === todayKey;

  const inventoryEntries = Object.entries(townState.inventory).filter(
    ([id, qty]) =>
      qty > 0 &&
      !id.startsWith('ing_') &&
      !id.startsWith('seed_') &&
      !id.startsWith('art_') &&
      !id.startsWith('item_'),
  );
  const critterCount = townState.fishBasket.length + townState.bugBasket.length;
  const totalSellCount =
    inventoryEntries.reduce((s, [, q]) => s + q, 0) + critterCount;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/30 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label={`${spec.buildingName} - ${spec.name}`}
        className="flex max-h-[min(88dvh,620px)] w-[min(520px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] bg-[#FFFDF7] shadow-2xl"
        style={{ borderColor: spec.accentColor }}
      >
        {/* Header */}
        <header
          className="flex items-center justify-between gap-2 px-4 py-3 text-white"
          style={{ backgroundColor: spec.accentColor }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border-2 border-white/50 text-sm font-extrabold shadow-sm"
              style={{ backgroundColor: spec.furColor, color: '#2D2620' }}
            >
              {spec.name[0]}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-sm font-extrabold leading-tight">
                {spec.buildingName}
              </h2>
              <p className="text-[11px] font-semibold leading-snug text-white/90">
                {spec.name} • {spec.roleTitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11.5px] font-extrabold tabular-nums text-[#92400E] shadow-sm">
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
        <div className="border-b border-[#EFE6D6] bg-[#F7EFE2] px-4 py-2.5">
          <p className="min-w-0 text-[11.5px] font-medium leading-snug text-[#3B3128]">
            “{feedback}”
          </p>
        </div>

        {/* Scrollable Shop Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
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

              <button
                type="button"
                disabled={claimedDaily}
                onClick={() => {
                  if (claimedDaily) return;
                  onUpdateTownState((prev) => ({
                    ...prev,
                    xuMay: prev.xuMay + 3,
                    lastDailyGiftDate: todayKey,
                  }));
                  onAdjustStats(0, 5);
                  onWaveNpc('mayor');
                  setFeedback('Chúc mừng! Barnaby đã trao +3 Xu Mây trợ cấp công dân hôm nay cho bạn!');
                }}
                className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition-colors ${
                  claimedDaily
                    ? 'border-[#E6DAC6] bg-[#F3ECE0] text-[#8C7B6B]'
                    : 'border-[#469B6C] bg-[#E8F6EE] text-[#1E4D33] active:scale-[0.99]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Gift className="h-5 w-5 text-[#469B6C]" />
                  <div>
                    <p className="text-xs font-extrabold">Quà Công Dân Hàng Ngày</p>
                    <p className="text-[11px] font-medium">
                      {claimedDaily ? 'Hôm nay đã nhận rồi, ngày mai quay lại nhé!' : 'Nhận miễn phí +3 Xu Mây'}
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-[#469B6C] px-2.5 py-1 text-[11px] font-extrabold text-white">
                  {claimedDaily ? 'Đã nhận' : '+3 Xu'}
                </span>
              </button>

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

          {/* 3. XƯỞNG RÈN (Detailed Hearth, Resource Bar & Readable Full-Text Forge Cards) */}
          {buildingId === 'blacksmith' && (
            <div className="space-y-3">
              {/* Forge Hearth Resource Summary */}
              <div className="rounded-2xl border border-[#E6CFC2] bg-[#FAF0E8] p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#7A3022]">
                    <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
                    Kho nguyên liệu lò rèn của bạn
                  </span>
                  <span className="text-[10px] font-bold text-[#8A5B47]">
                    Lò đang đỏ lửa
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {[
                    { id: 'mat_wood', label: 'Gỗ thông' },
                    { id: 'mat_stone', label: 'Đá khoáng' },
                    { id: 'ore_iron', label: 'Quặng sắt' },
                    { id: 'ore_gold', label: 'Quặng vàng' },
                    { id: 'mat_diamond', label: 'Kim cương' },
                    { id: 'mat_fossil_shell', label: 'Ốc hóa thạch' },
                  ].map((res) => (
                    <div
                      key={res.id}
                      className="flex items-center gap-1.5 rounded-xl border border-[#EAD7C9] bg-[#FFFDF8] px-2 py-1"
                    >
                      <Item3DIcon itemId={res.id} className="h-5 w-5 shrink-0" />
                      <div className="min-w-0 leading-tight">
                        <p className="text-[10px] font-bold text-[#5A4E43]">
                          {res.label}
                        </p>
                        <p className="text-[11px] font-extrabold tabular-nums text-[#2D2620]">
                          x{townState.inventory[res.id] ?? 0}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Segmented Sub-tabs */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#EFE1D4] p-1">
                <button
                  type="button"
                  onClick={() => setSubTab('tab1')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                    subTab === 'tab1'
                      ? 'bg-[#FFFDF7] text-[#7A3022] shadow-xs'
                      : 'text-[#6B5044] hover:text-[#2D2620]'
                  }`}
                >
                  <Hammer className="h-3.5 w-3.5 text-[#A14635]" />
                  <span>Đe Rèn Công Cụ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('tab2')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                    subTab === 'tab2'
                      ? 'bg-[#FFFDF7] text-[#7A3022] shadow-xs'
                      : 'text-[#6B5044] hover:text-[#2D2620]'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
                  <span>Lò Nung & Khoáng Sản</span>
                </button>
              </div>

              {subTab === 'tab1' ? (
                <div className="space-y-2">
                  {TOOL_CATALOG.filter(
                    (t) => t.category !== 'fishing_rod' && t.category !== 'bug_net',
                  ).map((tool) => {
                    const stack = townState.toolStacks[tool.id];
                    const ownedCount = stack?.count ?? 0;
                    const isFull = ownedCount >= MAX_TOOL_STACK;
                    const hasAllMats = tool.recipe.every(
                      (req) => (townState.inventory[req.itemId] ?? 0) >= req.qty,
                    );
                    const roleDesc =
                      tool.category === 'axe'
                        ? 'Đốn cây lấy gỗ & hái nấm dịu nhẹ hơn'
                        : tool.category === 'pickaxe'
                          ? tool.tier === 'iron' || tool.tier === 'gold'
                            ? 'Đập đá hang động săn Quặng Vàng & Kim Cương!'
                            : 'Đập đá lấy Đá Khoáng, Quặng Sắt & Vỏ Ốc'
                          : 'Xới cỏ thành ô đất trồng tại Thung Lũng';
                    const durMaxRef = tool.category === 'hoe' ? 380 : 110;
                    const durPct = Math.min(
                      100,
                      Math.round((tool.maxDurability / durMaxRef) * 100),
                    );
                    const tierLabel =
                      tool.tier === 'gold'
                        ? 'Cấp Vàng'
                        : tool.tier === 'iron'
                          ? 'Cấp Sắt'
                          : tool.tier === 'stone'
                            ? 'Cấp Đá'
                            : 'Cấp Gỗ';
                    const tierBadgeCls =
                      tool.tier === 'gold'
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : tool.tier === 'iron'
                          ? 'bg-[#E2E8F0] text-[#334155]'
                          : tool.tier === 'stone'
                            ? 'bg-[#E7E5E4] text-[#44403C]'
                            : 'bg-[#F5E6D3] text-[#7C4B2C]';
                    const barColorCls =
                      tool.tier === 'gold'
                        ? 'bg-[#EAB308]'
                        : tool.tier === 'iron'
                          ? 'bg-[#64748B]'
                          : tool.tier === 'stone'
                            ? 'bg-[#D97706]'
                            : 'bg-[#65A30D]';

                    return (
                      <div
                        key={tool.id}
                        className="rounded-2xl border border-[#E6D6C6] bg-[#FAF4E8] p-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-[#DFCEBC] bg-[#FFFDF7] shadow-2xs">
                            <Item3DIcon itemId={tool.id} className="h-10 w-10" />
                            {ownedCount > 0 && (
                              <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[9.5px] font-extrabold tabular-nums text-white">
                                x{ownedCount}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <h3 className="text-[13px] font-extrabold leading-snug text-[#2D2620]">
                                {tool.name}
                              </h3>
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${tierBadgeCls}`}
                              >
                                <Wrench className="h-2.5 w-2.5" />
                                {tierLabel}
                              </span>
                            </div>

                            <p className="mt-0.5 text-[11px] font-medium leading-snug text-[#6B5D50]">
                              {roleDesc}
                            </p>

                            {/* Durability bar + exact count */}
                            <div className="mt-1.5 flex items-center gap-2">
                              <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-bold tabular-nums text-[#5A4E43]">
                                <ShieldCheck className="h-3 w-3 text-[#2B7A57]" />
                                Độ bền {tool.maxDurability} lần
                              </span>
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5D7C6]">
                                <div
                                  className={`h-full rounded-full ${barColorCls}`}
                                  style={{ width: `${Math.max(14, durPct)}%` }}
                                />
                              </div>
                            </div>

                            {/* Full recipe chips & Forge action */}
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap gap-1">
                                {tool.recipe.map((req) => {
                                  const have = townState.inventory[req.itemId] ?? 0;
                                  const ok = have >= req.qty;
                                  return (
                                    <span
                                      key={req.itemId}
                                      className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
                                        ok
                                          ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#1E6B43]'
                                          : 'border-[#F2C6C6] bg-[#FDF2F2] text-[#B91C1C]'
                                      }`}
                                    >
                                      {getItemDisplayName(req.itemId)}: {have}/{req.qty}
                                    </span>
                                  );
                                })}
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
                                  setFeedback(
                                    `Keng keng! Bruno đã rèn xong ${tool.name} (độ bền ${tool.maxDurability}) cho bạn!`,
                                  );
                                }}
                                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-[11px] font-extrabold transition-transform ${
                                  isFull
                                    ? 'bg-[#E5DAC7] text-[#8C7B6B]'
                                    : hasAllMats
                                      ? 'bg-[#A14635] text-white shadow-xs hover:bg-[#8A392A] active:scale-95'
                                      : 'bg-[#E5DAC7] text-[#8C7B6B]'
                                }`}
                              >
                                {isFull
                                  ? 'Đầy (x99)'
                                  : hasAllMats
                                    ? 'Rèn ngay'
                                    : 'Thiếu đồ'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="rounded-2xl border border-[#F3D1B0] bg-[#FFF4E8] px-3 py-2 text-[11px] font-semibold leading-snug text-[#7C3D1E]">
                    Quặng tinh luyện trong lò cao của Bruno — dùng để rèn công cụ đá hoặc chế tạo bản vẽ kiến trúc tại Xưởng của Milo.
                  </div>

                  {BLACKSMITH_CATALOG.map((item) => {
                    const qty = townState.inventory[item.id] ?? 0;
                    const usageHint =
                      item.id === 'mat_stone'
                        ? 'Rèn Rìu Đá, Cuốc Đá, Cuốc Vườn Đá & đổi hạt hoa'
                        : item.id === 'ore_iron'
                          ? 'Rèn Rìu Sắt, Cuốc Sắt & Cuốc Vườn Sắt'
                          : item.id === 'ore_gold'
                            ? 'Rèn Rìu Vàng, Cuốc Vàng & Cuốc Vườn Vàng siêu bền'
                            : item.id === 'mat_diamond'
                              ? 'Kho báu hiếm trong hang (để túi, chưa có công thức chế tạo)'
                              : item.id === 'mat_fossil_shell'
                                ? 'Cổ vật rơi từ đá hang động (để túi, chưa có tính năng)'
                                : item.id === 'mat_iron'
                                  ? 'Chế tạo bản vẽ kiến trúc bền chắc'
                                  : 'Chế tạo Đèn Lồng & công trình phát sáng';
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6D6C6] bg-[#FAF4E8] p-3"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#DFCEBC] bg-[#FFFDF7]">
                            <Item3DIcon itemId={item.id} className="h-9 w-9" />
                            {qty > 0 && (
                              <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[9.5px] font-extrabold tabular-nums text-white">
                                x{qty}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-[13px] font-extrabold leading-snug text-[#2D2620]">
                              {item.name}
                            </h3>
                            <p className="text-[11px] font-medium leading-snug text-[#5A4E43]">
                              {item.desc}
                            </p>
                            <p className="mt-0.5 text-[10px] font-bold text-[#A14635]">
                              Công dụng: {usageHint}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            spendCoin(
                              1,
                              (prev) => ({
                                ...prev,
                                inventory: {
                                  ...prev.inventory,
                                  [item.id]: (prev.inventory[item.id] ?? 0) + 1,
                                },
                              }),
                              `Đã nhận 1 ${item.name} nóng hổi từ lò rèn!`,
                            )
                          }
                          className="shrink-0 rounded-xl bg-[#A14635] px-3 py-2 text-[11px] font-extrabold text-white shadow-xs hover:bg-[#8A392A] active:scale-95"
                        >
                          Mua • 1 Xu
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. QUÁN ĂN COCO (Món riêng 1 Xu — mua cầm tay ăn ngay, không cất túi) */}
          {buildingId === 'restaurant' && (
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-[#F3D1C6] bg-[#FFF4F0] px-3 py-2 text-[11px] font-bold leading-snug text-[#8F352E]">
                Đặc sản riêng của Quán Coco (1 Xu / món): mua xong nhân vật cầm trên tay ngay để thưởng thức hồi Thể lực, không cất được vào túi!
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
                          1,
                          (prev) => prev,
                          `Coco vừa gói nóng ${meal.name} vào tay bạn!`,
                        )
                      ) {
                        onBuyRestaurantMeal?.(meal);
                        onClose();
                      }
                    }}
                    className="shrink-0 rounded-xl bg-[#B84A4A] px-3 py-2 text-[11px] font-extrabold text-white shadow-xs hover:bg-[#9B3B3B] active:scale-95"
                  >
                    Mua • 1 Xu
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 5. TIỆM TẠP HÓA PIP (Bán toàn bộ nội thất nhà đồng giá 1 Xu + Thu mua đồ) */}
          {buildingId === 'grocery' && (
            <div className="space-y-2.5">
              <div className="flex gap-1.5">
                {[
                  ['tab1', 'Mua Nội Thất (1 Xu)'],
                  ['tab2', 'Thu Mua Đồ'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSubTab(id)}
                    className={`flex-1 rounded-xl py-1.5 text-xs font-extrabold transition-colors ${
                      subTab === id
                        ? 'bg-[#D67A38] text-white'
                        : 'bg-[#F3E9D8] text-[#5A4E43]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {subTab === 'tab1' ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-1 overflow-x-auto pb-1">
                    {FURNITURE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          setFurnitureCat(cat.key);
                        }}
                        className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                          furnitureCat === cat.key
                            ? 'bg-[#6F4E37] text-amber-50'
                            : 'bg-[#F3E9D8] text-[#5A4E43] hover:bg-[#E7D8BE]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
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
                          className="flex flex-col justify-between rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2"
                        >
                          <div className="relative flex h-20 items-center justify-center rounded-xl bg-[#FFFDF7]">
                            <FurnitureSvgPreview item={item} />
                            {ownedTotal > 0 && (
                              <span className="absolute top-1 right-1 rounded-md bg-[#E7F3EC] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#2B6E4A]">
                                Có x{ownedTotal}
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5">
                            <p className="line-clamp-2 min-h-[30px] text-[11px] font-extrabold leading-snug text-[#2D2620]">
                              {item.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  spendCoin(
                                    1,
                                    (prev) => ({
                                      ...prev,
                                      furnitureInventory: {
                                        ...(prev.furnitureInventory ?? {}),
                                        [item.id]:
                                          (prev.furnitureInventory?.[item.id] ?? 0) + 1,
                                      },
                                    }),
                                    `Quạc quạc! Đã mua ${item.name} (1 Xu). Vào nhà ở Thung Lũng mở Tủ Nội Thất để đặt nhé!`,
                                  )
                                ) {
                                  playCraftSound();
                                }
                              }}
                              className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-xl bg-[#D67A38] py-1.5 text-[11px] font-extrabold text-white shadow-xs hover:bg-[#BE682B] active:scale-95"
                            >
                              <Armchair className="h-3 w-3" />
                              <span>Mua • 1 Xu</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="rounded-xl bg-[#F4ECE0] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#6B5D50]">
                    Nông sản, hoa &amp; thành phẩm thung lũng được giữ lại để nấu ăn và chế biến.
                  </div>
                  {totalSellCount === 0 ? (
                    <p className="rounded-2xl bg-[#FAF4E8] p-4 text-center text-xs font-medium text-[#7A6350]">
                      Túi đồ thu hái, giỏ cá &amp; côn trùng của bạn đang trống!
                    </p>
                  ) : (
                    <>
                      {critterCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const gained = critterCount;
                            onUpdateTownState((prev) => ({
                              ...prev,
                              xuMay:
                                prev.xuMay +
                                prev.fishBasket.length +
                                prev.bugBasket.length,
                              fishBasket: [],
                              bugBasket: [],
                            }));
                            onWaveNpc('grocery');
                            setFeedback(
                              `Quạc quạc! Pip đã mua hết ${gained} cá & côn trùng (+${gained} Xu Mây)!`,
                            );
                          }}
                          className="flex w-full items-center justify-between rounded-xl border border-[#469B6C] bg-[#E8F6EE] px-3 py-2 text-xs font-extrabold text-[#1E5E42] active:scale-[0.99]"
                        >
                          <span>Bán tất cả cá &amp; côn trùng ({critterCount} con)</span>
                          <span className="rounded-lg bg-[#469B6C] px-2 py-0.5 text-[11px] text-white">
                            +{critterCount} Xu
                          </span>
                        </button>
                      )}

                      {inventoryEntries.map(([itemId, qty]) => (
                        <div
                          key={itemId}
                          className="flex items-center justify-between rounded-xl border border-[#E6DAC6] bg-[#FAF4E8] px-2.5 py-2"
                        >
                          <div className="flex items-center gap-2">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFFDF7]">
                              <Item3DIcon itemId={itemId} className="h-8 w-8" />
                            </div>
                            <div>
                              <p className="text-xs font-extrabold text-[#2D2620]">
                                {getItemDisplayName(itemId)}
                              </p>
                              <p className="text-[10px] font-semibold text-[#6B5D50]">
                                Đang có: x{qty}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTownState((prev) => ({
                                ...prev,
                                xuMay: prev.xuMay + 1,
                                inventory: {
                                  ...prev.inventory,
                                  [itemId]: Math.max(0, (prev.inventory[itemId] ?? 0) - 1),
                                },
                              }));
                              onWaveNpc('grocery');
                              setFeedback(
                                `Đã thu mua ${getItemDisplayName(itemId)}! Pip gửi bạn +1 Xu Mây nhé!`,
                              );
                            }}
                            className="rounded-xl bg-[#469B6C] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                          >
                            Bán +1 Xu
                          </button>
                        </div>
                      ))}

                      {[...townState.fishBasket].reverse().map((fish) => (
                        <div
                          key={fish.uid}
                          className="flex items-center justify-between rounded-xl border border-[#CBE4EE] bg-[#F2FAFD] px-2.5 py-2"
                        >
                          <div className="flex items-center gap-2">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFFDF7]">
                              <Item3DIcon itemId={fish.fishId} className="h-8 w-8" />
                            </div>
                            <div>
                              <p className="text-xs font-extrabold text-[#2D2620]">
                                {fish.name}
                              </p>
                              <p className="text-[10px] font-semibold text-[#5A4E43]">
                                {fish.weightKg.toFixed(2)} kg •{' '}
                                {fish.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTownState((prev) => ({
                                ...prev,
                                xuMay: prev.xuMay + 1,
                                fishBasket: prev.fishBasket.filter(
                                  (f) => f.uid !== fish.uid,
                                ),
                              }));
                              onWaveNpc('grocery');
                              setFeedback(
                                `Pip đã mua ${fish.name} (${fish.weightKg.toFixed(2)} kg) với giá +1 Xu Mây!`,
                              );
                            }}
                            className="rounded-xl bg-[#2B82A6] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                          >
                            Bán +1 Xu
                          </button>
                        </div>
                      ))}

                      {[...townState.bugBasket].reverse().map((bug) => (
                        <div
                          key={bug.uid}
                          className="flex items-center justify-between rounded-xl border border-[#C6E8D4] bg-[#F2FBF6] px-2.5 py-2"
                        >
                          <div className="flex items-center gap-2">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFFDF7]">
                              <Item3DIcon itemId={bug.bugId} className="h-8 w-8" />
                            </div>
                            <div>
                              <p className="text-xs font-extrabold text-[#2D2620]">
                                {bug.name}
                              </p>
                              <p className="text-[10px] font-semibold text-[#5A4E43]">
                                {bug.weightKg.toFixed(2)} kg •{' '}
                                {bug.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTownState((prev) => ({
                                ...prev,
                                xuMay: prev.xuMay + 1,
                                bugBasket: prev.bugBasket.filter(
                                  (b) => b.uid !== bug.uid,
                                ),
                              }));
                              onWaveNpc('grocery');
                              setFeedback(
                                `Pip đã mua ${bug.name} (${bug.weightKg.toFixed(2)} kg) với giá +1 Xu Mây!`,
                              );
                            }}
                            className="rounded-xl bg-[#2B7A57] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                          >
                            Bán +1 Xu
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 6. TIỆM PHỤ KIỆN */}
          {buildingId === 'accessories' && (
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#5A4E43]">
                  <Sparkles className="h-3.5 w-3.5 text-[#6770BA]" />
                  Phụ kiện cầm tay & Ba lô (Bấm mua/đeo thử ngay!)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PROP_OPTIONS.filter((p) => p.id !== 'none').map((prop) => {
                    const unlocked = townState.unlockedProps.includes(prop.id);
                    const equipped = outfit.prop === prop.id;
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
                                1,
                                (prev) => ({
                                  ...prev,
                                  unlockedProps: [...prev.unlockedProps, prop.id],
                                }),
                                `Đã mua & trang bị ${prop.label}!`,
                              )
                            ) {
                              onChangeOutfit({ ...outfit, prop: prop.id });
                            }
                          }
                        }}
                        className={`flex items-center justify-between rounded-xl border p-2 text-left text-xs font-bold transition-colors ${
                          equipped
                            ? 'border-[#6770BA] bg-[#E8EAFA] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        <span className="truncate">{prop.label}</span>
                        <span
                          className={`ml-1 shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                            equipped
                              ? 'bg-[#6770BA] text-white'
                              : unlocked
                                ? 'bg-[#469B6C] text-white'
                                : 'bg-[#D97706] text-white'
                          }`}
                        >
                          {equipped ? 'Đang dùng' : unlocked ? 'Đeo' : '1 Xu'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold text-[#5A4E43]">Mũ Xinh (Mua vĩnh viễn 1 Xu Mây)</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {HAT_OPTIONS.filter((h) => h.id !== 'none').map((hat) => {
                    const unlocked = townState.unlockedHats.includes(hat.id);
                    const equipped = outfit.hat === hat.id;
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
                              1,
                              (prev) => ({
                                ...prev,
                                unlockedHats: Array.from(new Set([...prev.unlockedHats, hat.id])),
                              }),
                              `Lily đã gói ${hat.label} cho bạn! (+1 Mũ mới)`,
                            )
                          ) {
                            onChangeOutfit({ ...outfit, hat: hat.id });
                          }
                        }}
                        className={`flex items-center justify-between rounded-xl border p-2 text-left text-xs font-bold ${
                          equipped
                            ? 'border-[#6770BA] bg-[#E8EAFA] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        <span>{hat.label}</span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold text-white ${
                            equipped
                              ? 'bg-[#6770BA]'
                              : unlocked
                                ? 'bg-[#469B6C]'
                                : 'bg-[#D97706]'
                          }`}
                        >
                          {equipped ? 'Đang đội' : unlocked ? 'Đội' : '1 Xu'}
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
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#5A4E43]">
                  <Shirt className="h-3.5 w-3.5 text-[#9E4770]" />
                  Kiểu Áo (Mua vĩnh viễn 1 Xu Mây)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {TOP_OPTIONS.map((opt) => {
                    const unlocked = townState.unlockedTops.includes(opt.id);
                    const equipped = outfit.top === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (equipped) return;
                          if (unlocked) {
                            onChangeOutfit({ ...outfit, top: opt.id });
                            onWaveNpc('fashion');
                            setFeedback(`Bạn đang mặc ${opt.label}!`);
                          } else if (
                            spendCoin(
                              1,
                              (prev) => ({
                                ...prev,
                                unlockedTops: Array.from(new Set([...prev.unlockedTops, opt.id])),
                              }),
                              `Tuyệt đẹp! Chloe đã may cho bạn ${opt.label} vừa vặn!`,
                            )
                          ) {
                            onChangeOutfit({ ...outfit, top: opt.id });
                          }
                        }}
                        className={`flex items-center justify-between rounded-xl border p-2 text-xs font-bold ${
                          equipped
                            ? 'border-[#9E4770] bg-[#FCE7F3] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold text-white ${
                            equipped
                              ? 'bg-[#9E4770]'
                              : unlocked
                                ? 'bg-[#469B6C]'
                                : 'bg-[#D97706]'
                          }`}
                        >
                          {equipped ? 'Đang mặc' : unlocked ? 'Mặc' : '1 Xu'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex items-center justify-between rounded-xl bg-[#FAF4E8] px-2.5 py-2">
                  <span className="text-[11px] font-bold text-[#5A4E43]">Nhuộm màu áo (Miễn phí)</span>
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
                <p className="mb-1.5 text-[11px] font-bold text-[#5A4E43]">Quần &amp; Váy (Mua vĩnh viễn 1 Xu Mây)</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {BOTTOM_OPTIONS.map((opt) => {
                    const unlocked = townState.unlockedBottoms.includes(opt.id);
                    const equipped = outfit.bottom === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (equipped) return;
                          if (unlocked) {
                            onChangeOutfit({ ...outfit, bottom: opt.id });
                            onWaveNpc('fashion');
                            setFeedback(`Đã đổi sang ${opt.label}!`);
                          } else if (
                            spendCoin(
                              1,
                              (prev) => ({
                                ...prev,
                                unlockedBottoms: Array.from(
                                  new Set([...prev.unlockedBottoms, opt.id]),
                                ),
                              }),
                              `Đã mua & đổi sang ${opt.label} rất hợp với bạn!`,
                            )
                          ) {
                            onChangeOutfit({ ...outfit, bottom: opt.id });
                          }
                        }}
                        className={`rounded-xl border p-2 text-center text-[11px] font-bold ${
                          equipped
                            ? 'border-[#9E4770] bg-[#FCE7F3] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        <div>{opt.label}</div>
                        <div
                          className={`mt-1 text-[10px] font-extrabold ${
                            equipped
                              ? 'text-[#9E4770]'
                              : unlocked
                                ? 'text-[#2F7D5E]'
                                : 'text-[#D97706]'
                          }`}
                        >
                          {equipped ? 'Đang mặc' : unlocked ? 'Mặc' : '1 Xu'}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex items-center justify-between rounded-xl bg-[#FAF4E8] px-2.5 py-2">
                  <span className="text-[11px] font-bold text-[#5A4E43]">Màu quần / váy</span>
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
                          1,
                          (prev) => ({
                            ...prev,
                            inventory: {
                              ...prev.inventory,
                              item_pet_food: (prev.inventory.item_pet_food ?? 0) + 3,
                            },
                          }),
                          'Ollie gửi bạn 3 Bánh Thưởng Pet thơm ngon nhé!',
                        )
                      }
                      className="shrink-0 rounded-xl bg-[#EC4899] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                    >
                      Mua 1 Xu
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
                                  1,
                                  (prev) => ({
                                    ...prev,
                                    adoptedPets: [...prev.adoptedPets, pet.id],
                                    activePetId: pet.id,
                                  }),
                                  `Hoan hô! Bé ${pet.name} (${pet.speciesLabel}) đã trở thành bạn đồng hành của bạn!`,
                                )
                              }
                              className="mt-1.5 w-full rounded-xl bg-[#56B48F] py-1 text-[10px] font-extrabold text-white active:scale-95"
                            >
                              1 Xu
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

          {/* 9. CỬA HÀNG SINH VẬT (TRỨNG & THU MUA CÁ / BỌ) */}
          {buildingId === 'creatures' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#E4F4F5] p-1">
                <button
                  type="button"
                  onClick={() => setSubTab('tab1')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                    subTab === 'tab1'
                      ? 'bg-[#FFFDF7] text-[#1E5E61] shadow-xs'
                      : 'text-[#4E7A7D] hover:text-[#1E5E61]'
                  }`}
                >
                  <Egg className="h-3.5 w-3.5 text-[#36979B]" />
                  <span>Trứng & Lồng ấp</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('tab2')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                    subTab === 'tab2'
                      ? 'bg-[#FFFDF7] text-[#1E5E61] shadow-xs'
                      : 'text-[#4E7A7D] hover:text-[#1E5E61]'
                  }`}
                >
                  <Fish className="h-3.5 w-3.5 text-[#2B82A6]" />
                  <span>Thu mua Cá & Bọ ({critterCount})</span>
                </button>
              </div>

              {subTab === 'tab1' ? (
                <>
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
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateTownState((prev) => ({
                                        ...prev,
                                        incubatorSlots: prev.incubatorSlots.map((s) =>
                                          s.slotId === slot.slotId
                                            ? { ...s, progress: Math.min(100, s.progress + 25) }
                                            : s,
                                        ),
                                      }));
                                      setFeedback('Bạn đã truyền hơi ấm cho quả trứng (+25%)!');
                                    }}
                                    className="rounded-lg bg-[#E0F2FE] px-2.5 py-1 text-[10.5px] font-extrabold text-[#0369A1] active:scale-95"
                                  >
                                    Ủ ấm (+25%)
                                  </button>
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
                                      onAdjustStats(0, 8);
                                      onWaveNpc('creatures');
                                      setFeedback(
                                        `Kỳ diệu quá! Quả trứng nở ra bé "${eggDef.creatureName}" (${eggDef.rarityLabel})!`,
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
                              1,
                              (prev) => ({
                                ...prev,
                                incubatorSlots: [
                                  ...prev.incubatorSlots,
                                  {
                                    slotId: Date.now() + Math.floor(Math.random() * 1000),
                                    eggTypeId: egg.id,
                                    progress: 20,
                                  },
                                ],
                              }),
                              `Đã đặt ${egg.eggName} vào lồng ấp! Chạm "Ủ ấm" hoặc chờ một lát nhé.`,
                            );
                          }}
                          className="mt-2 w-full rounded-xl bg-[#36979B] py-1.5 text-[10.5px] font-extrabold text-white active:scale-95"
                        >
                          Mua Trứng • 1 Xu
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
                </>
              ) : (
                <div className="space-y-1.5">
                  {critterCount === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#BFE6E8] bg-[#EFFBFC] px-3 py-6 text-center">
                      <Bug className="mb-1.5 h-6 w-6 text-[#36979B]" />
                      <p className="text-xs font-extrabold text-[#1E5E61]">
                        Chưa có cá hoặc côn trùng nào để bán
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#4E7A7D]">
                        Hãy câu cá dưới suối hoặc dùng vợt bắt bọ rồi mang tới đây bán lấy 1 Xu Mây mỗi con nhé!
                      </p>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const gained = critterCount;
                          onUpdateTownState((prev) => ({
                            ...prev,
                            xuMay: prev.xuMay + prev.fishBasket.length + prev.bugBasket.length,
                            fishBasket: [],
                            bugBasket: [],
                          }));
                          onWaveNpc('creatures');
                          setFeedback(
                            `Ộp ộp! Nova cảm ơn bạn đã đóng góp ${gained} mẫu sinh vật nghiên cứu (+${gained} Xu Mây)!`,
                          );
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-[#36979B] bg-[#EFFBFC] px-3 py-2 text-xs font-extrabold text-[#1E5E61] active:scale-[0.99]"
                      >
                        <span>Gửi tất cả mẫu sinh vật ({critterCount} con)</span>
                        <span className="rounded-lg bg-[#36979B] px-2 py-0.5 text-[11px] text-white">
                          +{critterCount} Xu
                        </span>
                      </button>

                      {[...townState.fishBasket].reverse().map((fish) => (
                        <div
                          key={fish.uid}
                          className="flex items-center justify-between rounded-xl border border-[#CBE4EE] bg-[#F2FAFD] px-2.5 py-2"
                        >
                          <div className="flex items-center gap-2">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFFDF7]">
                              <Item3DIcon itemId={fish.fishId} className="h-8 w-8" />
                            </div>
                            <div>
                              <p className="text-xs font-extrabold text-[#2D2620]">
                                {fish.name}
                              </p>
                              <p className="text-[10px] font-semibold text-[#5A4E43]">
                                {fish.weightKg.toFixed(2)} kg • {fish.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTownState((prev) => ({
                                ...prev,
                                xuMay: prev.xuMay + 1,
                                fishBasket: prev.fishBasket.filter((f) => f.uid !== fish.uid),
                              }));
                              onWaveNpc('creatures');
                              setFeedback(`Nova đã nhận mẫu ${fish.name} (${fish.weightKg.toFixed(2)} kg)! Gửi bạn +1 Xu Mây.`);
                            }}
                            className="rounded-xl bg-[#2B82A6] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                          >
                            Bán +1 Xu
                          </button>
                        </div>
                      ))}

                      {[...townState.bugBasket].reverse().map((bug) => (
                        <div
                          key={bug.uid}
                          className="flex items-center justify-between rounded-xl border border-[#C6E8D4] bg-[#F2FBF6] px-2.5 py-2"
                        >
                          <div className="flex items-center gap-2">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFFDF7]">
                              <Item3DIcon itemId={bug.bugId} className="h-8 w-8" />
                            </div>
                            <div>
                              <p className="text-xs font-extrabold text-[#2D2620]">
                                {bug.name}
                              </p>
                              <p className="text-[10px] font-semibold text-[#5A4E43]">
                                {bug.weightKg.toFixed(2)} kg • {bug.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTownState((prev) => ({
                                ...prev,
                                xuMay: prev.xuMay + 1,
                                bugBasket: prev.bugBasket.filter((b) => b.uid !== bug.uid),
                              }));
                              onWaveNpc('creatures');
                              setFeedback(`Nova đã ghi nhận mẫu ${bug.name} (${bug.weightKg.toFixed(2)} kg)! Gửi bạn +1 Xu Mây.`);
                            }}
                            className="rounded-xl bg-[#2B7A57] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                          >
                            Bán +1 Xu
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
