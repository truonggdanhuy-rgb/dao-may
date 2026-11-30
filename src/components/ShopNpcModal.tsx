import React, { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Egg,
  Gift,
  Hammer,
  Heart,
  PawPrint,
  ScrollText,
  Shirt,
  ShoppingBag,
  Sparkles,
  Utensils,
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
  BLUEPRINT_CATALOG,
  EGG_CATALOG,
  GROCERY_CATALOG,
  PET_CATALOG,
  RESTAURANT_MENU,
  TOWN_NPC_SPECS,
  TownBuildingId,
  TownPlayerState,
  getItemDisplayName,
} from '../types/townSystem';

interface ShopNpcModalProps {
  buildingId: TownBuildingId;
  townState: TownPlayerState;
  outfit: OutfitConfig;
  onUpdateTownState: (updater: (prev: TownPlayerState) => TownPlayerState) => void;
  onChangeOutfit: (next: OutfitConfig) => void;
  onAdjustStats: (deltaEnergy: number, deltaHappiness: number) => void;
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
  onWaveNpc,
  onClose,
}) => {
  const spec = TOWN_NPC_SPECS.find((s) => s.id === buildingId) ?? TOWN_NPC_SPECS[0];
  const [feedback, setFeedback] = useState(spec.greeting);
  const [townNameDraft, setTownNameDraft] = useState(townState.townName);
  const [subTab, setSubTab] = useState<string>('tab1');

  useEffect(() => {
    setFeedback(spec.greeting);
    setSubTab('tab1');
    setTownNameDraft(townState.townName);
  }, [buildingId, spec.greeting, townState.townName]);

  const spendCoin = (
    cost: number,
    apply: (prev: TownPlayerState) => TownPlayerState,
    successMsg: string,
  ): boolean => {
    if (townState.xuMay < cost) {
      setFeedback('Bạn chưa đủ Xu Mây rồi! Ghé Tòa Thị Chính nhận quà hoặc bán nông sản ở Tiệm Tạp Hóa nhé.');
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
    ([, qty]) => qty > 0,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/30 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label={`${spec.buildingName} - ${spec.name}`}
        className="flex max-h-[min(86dvh,560px)] w-[min(460px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] bg-[#FFFDF7] shadow-2xl"
        style={{ borderColor: spec.accentColor }}
      >
        {/* Header */}
        <header
          className="flex items-center justify-between gap-2 px-4 py-3 text-white"
          style={{ backgroundColor: spec.accentColor }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border-2 border-white/50 text-sm font-extrabold shadow-sm"
              style={{ backgroundColor: spec.furColor, color: '#2D2620' }}
            >
              {spec.name[0]}
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-extrabold leading-tight">
                {spec.buildingName}
              </h2>
              <p className="truncate text-[11px] font-semibold text-white/90">
                {spec.name} • {spec.roleTitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-xs font-extrabold text-[#92400E] shadow-sm">
              <Coins className="h-3.5 w-3.5 text-[#D97706]" />
              {townState.xuMay} Xu Mây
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
          <p className="text-xs font-medium leading-relaxed text-[#3B3128]">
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

          {/* 2. XƯỞNG CHẾ TẠO BẢN VẼ */}
          {buildingId === 'blueprint' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3E9D8] p-1">
                <button
                  type="button"
                  onClick={() => setSubTab('tab1')}
                  className={`rounded-lg py-1.5 text-xs font-bold ${
                    subTab === 'tab1' ? 'bg-white text-[#2D2620] shadow-sm' : 'text-[#6B5D50]'
                  }`}
                >
                  Mua & Chế tạo Bản vẽ
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('tab2')}
                  className={`rounded-lg py-1.5 text-xs font-bold ${
                    subTab === 'tab2' ? 'bg-white text-[#2D2620] shadow-sm' : 'text-[#6B5D50]'
                  }`}
                >
                  Thành phẩm đã làm ({Object.values(townState.craftedProducts).reduce((a, b) => a + b, 0)})
                </button>
              </div>

              {subTab === 'tab1' ? (
                <div className="space-y-2">
                  {BLUEPRINT_CATALOG.map((bp) => {
                    const ownedBp = townState.ownedBlueprints.includes(bp.id);
                    const hasAllMats = bp.recipe.every(
                      (req) => (townState.inventory[req.itemId] ?? 0) >= req.qty,
                    );
                    return (
                      <div
                        key={bp.id}
                        className="rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D2620]">
                              <ScrollText className="h-3.5 w-3.5 text-[#437C73]" />
                              {bp.name}
                            </p>
                            <p className="text-[11px] text-[#6B5D50]">{bp.desc}</p>
                            <p className="mt-1 text-[10.5px] font-bold text-[#437C73]">
                              Cần:{' '}
                              {bp.recipe
                                .map(
                                  (r) =>
                                    `${getItemDisplayName(r.itemId)} (${townState.inventory[r.itemId] ?? 0}/${r.qty})`,
                                )
                                .join(' + ')}
                            </p>
                          </div>

                          {!ownedBp ? (
                            <button
                              type="button"
                              onClick={() =>
                                spendCoin(
                                  1,
                                  (prev) => ({
                                    ...prev,
                                    ownedBlueprints: [...prev.ownedBlueprints, bp.id],
                                  }),
                                  `Đã mở khóa ${bp.name}! Hãy chuẩn bị đủ nguyên liệu để chế tạo nhé.`,
                                )
                              }
                              className="shrink-0 rounded-xl bg-[#437C73] px-2.5 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                            >
                              Mua 1 Xu
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!hasAllMats}
                              onClick={() => {
                                if (!hasAllMats) return;
                                onUpdateTownState((prev) => {
                                  const nextInv = { ...prev.inventory };
                                  for (const req of bp.recipe) {
                                    nextInv[req.itemId] = Math.max(
                                      0,
                                      (nextInv[req.itemId] ?? 0) - req.qty,
                                    );
                                  }
                                  return {
                                    ...prev,
                                    inventory: nextInv,
                                    craftedProducts: {
                                      ...prev.craftedProducts,
                                      [bp.productName]:
                                        (prev.craftedProducts[bp.productName] ?? 0) + 1,
                                    },
                                  };
                                });
                                onAdjustStats(-2, 6);
                                onWaveNpc('blueprint');
                                setFeedback(`Ting ting! Bạn đã chế tạo thành công "${bp.productName}"!`);
                              }}
                              className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold ${
                                hasAllMats
                                  ? 'bg-[#D97706] text-white active:scale-95'
                                  : 'bg-[#E5DAC7] text-[#8C7B6B]'
                              }`}
                            >
                              {hasAllMats ? 'Chế tạo ngay' : 'Thiếu đồ'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {Object.entries(townState.craftedProducts).length === 0 ? (
                    <p className="rounded-2xl bg-[#FAF4E8] p-4 text-center text-xs font-medium text-[#7A6350]">
                      Chưa có thành phẩm nào. Mua bản vẽ và tìm gỗ ở Tạp Hóa / sắt ở Xưởng Rèn để chế tạo nhé!
                    </p>
                  ) : (
                    Object.entries(townState.craftedProducts).map(([name, count]) => (
                      <div
                        key={name}
                        className="flex items-center justify-between rounded-xl border border-[#E6DAC6] bg-[#FAF4E8] px-3 py-2 text-xs font-bold text-[#2D2620]"
                      >
                        <span>{name}</span>
                        <span className="rounded-full bg-[#437C73] px-2 py-0.5 text-[11px] text-white">
                          x{count}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. XƯỞNG RÈN */}
          {buildingId === 'blacksmith' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {BLACKSMITH_CATALOG.map((item) => {
                const isTool = item.kind === 'tool';
                const ownedTool = isTool && townState.ownedTools.includes(item.id);
                const qty = townState.inventory[item.id] ?? 0;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D2620]">
                          <Hammer className="h-3.5 w-3.5 text-[#A14635]" />
                          {item.name}
                        </span>
                        {!isTool && qty > 0 && (
                          <span className="text-[10px] font-bold text-[#6B5D50]">Có: {qty}</span>
                        )}
                      </div>
                      <p className="mt-1 text-[10.5px] text-[#6B5D50]">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={ownedTool}
                      onClick={() =>
                        spendCoin(
                          1,
                          (prev) =>
                            isTool
                              ? { ...prev, ownedTools: [...prev.ownedTools, item.id] }
                              : {
                                  ...prev,
                                  inventory: {
                                    ...prev.inventory,
                                    [item.id]: (prev.inventory[item.id] ?? 0) + 1,
                                  },
                                },
                          isTool
                            ? `Đã rèn xong ${item.name}! Công cụ đã vào túi đồ của bạn.`
                            : `Đã nhận 1 ${item.name} nóng hổi từ lò rèn!`,
                        )
                      }
                      className={`mt-2 w-full rounded-xl py-1.5 text-[11px] font-extrabold ${
                        ownedTool
                          ? 'bg-[#E5DAC7] text-[#8C7B6B]'
                          : 'bg-[#A14635] text-white active:scale-95'
                      }`}
                    >
                      {ownedTool ? 'Đã sở hữu' : 'Mua / Rèn • 1 Xu'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* 4. QUÁN ĂN */}
          {buildingId === 'restaurant' && (
            <div className="space-y-2">
              {RESTAURANT_MENU.map((meal) => {
                const canCookFree = meal.cookIngs.every(
                  (ing) => (townState.inventory[ing.itemId] ?? 0) >= ing.qty,
                );
                return (
                  <div
                    key={meal.id}
                    className="rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D2620]">
                          <Utensils className="h-3.5 w-3.5 text-[#B84A4A]" />
                          {meal.name}
                        </p>
                        <p className="text-[10.5px] text-[#6B5D50]">{meal.desc}</p>
                        <p className="mt-1 text-[10.5px] font-bold text-[#3E8E63]">
                          +{meal.energyGain}% Sức khỏe • +{meal.happinessGain}% Vui vẻ
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              spendCoin(
                                1,
                                (prev) => prev,
                                `Ngon tuyệt! Món ${meal.name} giúp bạn tràn đầy năng lượng!`,
                              )
                            ) {
                              onAdjustStats(meal.energyGain, meal.happinessGain);
                            }
                          }}
                          className="rounded-xl bg-[#B84A4A] px-2.5 py-1 text-[11px] font-extrabold text-white active:scale-95"
                        >
                          Ăn • 1 Xu
                        </button>
                        {canCookFree && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTownState((prev) => {
                                const nextInv = { ...prev.inventory };
                                for (const ing of meal.cookIngs) {
                                  nextInv[ing.itemId] = Math.max(
                                    0,
                                    (nextInv[ing.itemId] ?? 0) - ing.qty,
                                  );
                                }
                                return { ...prev, inventory: nextInv };
                              });
                              onAdjustStats(meal.energyGain, meal.happinessGain);
                              onWaveNpc('restaurant');
                              setFeedback(`Tự nấu thành công ${meal.name} miễn phí từ nguyên liệu trong túi!`);
                            }}
                            className="rounded-xl bg-[#469B6C] px-2.5 py-1 text-[10px] font-extrabold text-white active:scale-95"
                          >
                            Tự nấu (Miễn phí)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 5. TIỆM TẠP HÓA */}
          {buildingId === 'grocery' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3E9D8] p-1">
                <button
                  type="button"
                  onClick={() => setSubTab('tab1')}
                  className={`rounded-lg py-1.5 text-xs font-bold ${
                    subTab === 'tab1' ? 'bg-white text-[#2D2620] shadow-sm' : 'text-[#6B5D50]'
                  }`}
                >
                  Mua hàng (1 Xu Mây)
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('tab2')}
                  className={`rounded-lg py-1.5 text-xs font-bold ${
                    subTab === 'tab2' ? 'bg-white text-[#2D2620] shadow-sm' : 'text-[#6B5D50]'
                  }`}
                >
                  Bán đồ trong túi ({inventoryEntries.reduce((s, [, q]) => s + q, 0)})
                </button>
              </div>

              {subTab === 'tab1' ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {GROCERY_CATALOG.map((item) => {
                    const owned = townState.inventory[item.id] ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D2620]">
                              <ShoppingBag className="h-3.5 w-3.5 text-[#D67A38]" />
                              {item.name}
                            </span>
                            {owned > 0 && (
                              <span className="text-[10px] font-bold text-[#6B5D50]">
                                Có: {owned}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[10.5px] text-[#6B5D50]">{item.desc}</p>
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
                              `Quạc! Bạn đã mua 1 ${item.name}!`,
                            )
                          }
                          className="mt-2 w-full rounded-xl bg-[#D67A38] py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                        >
                          Mua • 1 Xu Mây
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {inventoryEntries.length === 0 ? (
                    <p className="rounded-2xl bg-[#FAF4E8] p-4 text-center text-xs font-medium text-[#7A6350]">
                      Túi đồ của bạn đang trống!
                    </p>
                  ) : (
                    inventoryEntries.map(([itemId, qty]) => (
                      <div
                        key={itemId}
                        className="flex items-center justify-between rounded-xl border border-[#E6DAC6] bg-[#FAF4E8] px-3 py-2"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-[#2D2620]">
                            {getItemDisplayName(itemId)}
                          </p>
                          <p className="text-[10px] font-semibold text-[#6B5D50]">
                            Đang có: {qty}
                          </p>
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
                            setFeedback(`Đã thu mua ${getItemDisplayName(itemId)}! Pip gửi bạn +1 Xu Mây nhé!`);
                          }}
                          className="rounded-xl bg-[#469B6C] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                        >
                          Bán +1 Xu
                        </button>
                      </div>
                    ))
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
                <p className="mb-1.5 text-[11px] font-bold text-[#5A4E43]">Mũ Xinh</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {HAT_OPTIONS.filter((h) => h.id !== 'none').map((hat) => {
                    const equipped = outfit.hat === hat.id;
                    return (
                      <button
                        key={hat.id}
                        type="button"
                        onClick={() => {
                          onChangeOutfit({ ...outfit, hat: equipped ? 'none' : hat.id });
                          onWaveNpc('accessories');
                          setFeedback(`Đã đổi sang ${equipped ? 'không đội mũ' : hat.label}!`);
                        }}
                        className={`flex items-center justify-between rounded-xl border p-2 text-left text-xs font-bold ${
                          equipped
                            ? 'border-[#6770BA] bg-[#E8EAFA] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                        }`}
                      >
                        <span>{hat.label}</span>
                        <span className="rounded-lg bg-[#6770BA] px-2 py-0.5 text-[10px] text-white">
                          {equipped ? 'Đang đội' : 'Đội'}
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
                  Kiểu Áo (May & mặc ngay — 1 Xu Mây)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {TOP_OPTIONS.map((opt) => {
                    const equipped = outfit.top === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (equipped) return;
                          if (
                            spendCoin(
                              1,
                              (prev) => prev,
                              `Tuyệt đẹp! Chloe đã may cho bạn bộ ${opt.label} vừa vặn!`,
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
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                            equipped ? 'bg-[#9E4770] text-white' : 'bg-[#D97706] text-white'
                          }`}
                        >
                          {equipped ? 'Đang mặc' : '1 Xu'}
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
                <p className="mb-1.5 text-[11px] font-bold text-[#5A4E43]">Quần & Váy (1 Xu Mây)</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {BOTTOM_OPTIONS.map((opt) => {
                    const equipped = outfit.bottom === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (equipped) return;
                          if (
                            spendCoin(
                              1,
                              (prev) => prev,
                              `Đã đổi sang ${opt.label} rất hợp với bạn!`,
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
                        <div className="mt-1 text-[10px] text-[#9E4770]">
                          {equipped ? 'Đang mặc' : '1 Xu'}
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
              {PET_CATALOG.map((pet) => {
                const adopted = townState.adoptedPets.includes(pet.id);
                const active = townState.activePetId === pet.id;
                return (
                  <div
                    key={pet.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: pet.color }}
                      >
                        <PawPrint className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-[#2D2620]">
                          {pet.name} • {pet.speciesLabel}
                        </p>
                        <p className="text-[10.5px] text-[#6B5D50]">{pet.trait}</p>
                      </div>
                    </div>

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
                        className="shrink-0 rounded-xl bg-[#56B48F] px-2.5 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                      >
                        Nhận nuôi • 1 Xu
                      </button>
                    ) : (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onAdjustStats(0, 5);
                            onWaveNpc('pets');
                            setFeedback(`Bé ${pet.name} vẫy đuôi thích thú! (+5% Vui vẻ)`);
                          }}
                          className="flex items-center gap-1 rounded-xl bg-[#EC4899] px-2 py-1.5 text-[10.5px] font-extrabold text-white active:scale-95"
                        >
                          <Heart className="h-3 w-3" />
                          Vuốt ve
                        </button>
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
                          className={`rounded-xl px-2 py-1.5 text-[10.5px] font-extrabold ${
                            active
                              ? 'bg-[#2D2620] text-white'
                              : 'border border-[#56B48F] bg-white text-[#2F7D5E]'
                          }`}
                        >
                          {active ? 'Đang chọn' : 'Chọn'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 9. CỬA HÀNG SINH VẬT (TRỨNG & ẤP TRỨNG) */}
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
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
