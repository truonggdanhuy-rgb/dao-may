import React, { useEffect, useState } from 'react';
import {
  Armchair,
  Check,
  Coins,
  Egg,
  Feather,
  Flame,
  FlaskConical,
  Hammer,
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
  CharacterSpecies,
  HAT_OPTIONS,
  MOUNT_OPTIONS,
  OutfitConfig,
  PROP_OPTIONS,
  SET_OPTIONS,
  SHOES_OPTIONS,
  TOP_COLOR_SWATCHES,
  TOP_OPTIONS,
} from '../types/character';
import {
  BLACKSMITH_CATALOG,
  BLUEPRINT_CATALOG,
  BOTTOM_PRICES,
  HAT_PRICES,
  MAX_TOOL_STACK,
  MOUNT_PRICES,
  PET_CATALOG,
  PET_FOOD_PACK,
  PROP_PRICES,
  RESTAURANT_MENU,
  RestaurantMealDef,
  SET_PRICES,
  SHOES_PRICES,
  TOOL_CATALOG,
  TOP_PRICES,
  TOWN_NPC_SPECS,
  TownBuildingId,
  TownPlayerState,
  getItemDisplayName,
} from '../types/townSystem';
import {
  CREATURE_CATALOG,
  CreatureStageIndex,
  EGG_ELIXIR_ITEM,
  EGG_STANDARD_COST,
  createInitialOwnedEggProgress,
} from '../features/creatures/creatureCatalog';
import { CreaturePreview3D } from '../features/creatures/CreaturePreview3D';
import { PetPreview3D } from './PetPreview3D';
import { Item3DIcon } from './Item3DIcon';
import { playCraftSound, soundFX } from '../utils/soundEffects';
import {
  FURNITURE_BY_ID,
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
} from '../data/furnitureCatalog';
import { FurnitureCategory } from '../types/furniture';
import { FurnitureSvgPreview } from './FurnitureModal';
import {
  BottomItemIcon,
  HatItemIcon,
  MountItemIcon,
  PetCatalogIcon,
  PropItemIcon,
  SetItemIcon,
  ShoesItemIcon,
  TopItemIcon,
} from '../wardrobe/WardrobeItemIcon';

interface ShopNpcModalProps {
  buildingId: TownBuildingId;
  townState: TownPlayerState;
  species?: CharacterSpecies;
  outfit: OutfitConfig;
  happiness?: number;
  onUpdateTownState: (updater: (prev: TownPlayerState) => TownPlayerState) => void;
  onChangeOutfit: (next: OutfitConfig) => void;
  onAdjustStats: (deltaEnergy: number, deltaHappiness: number) => void;
  onBuyRestaurantMeal?: (meal: RestaurantMealDef) => void;
  onWaveNpc: (id: TownBuildingId) => void;
  onCraftSuccess?: () => void;
  onPetCareSuccess?: () => void;
  onCareShopPet?: (petName: string) => string;
  onOpenEggsPhone?: () => void;
  onClose: () => void;
}

export const ShopNpcModal: React.FC<ShopNpcModalProps> = ({
  buildingId,
  townState,
  species = 'dog',
  outfit,
  happiness = 100,
  onUpdateTownState,
  onChangeOutfit,
  onAdjustStats,
  onBuyRestaurantMeal,
  onWaveNpc,
  onCraftSuccess,
  onOpenEggsPhone,
  onClose,
}) => {
  const spec = TOWN_NPC_SPECS.find((s) => s.id === buildingId) ?? TOWN_NPC_SPECS[0];
  const [feedback, setFeedback] = useState(spec.greeting);
  const [townNameDraft, setTownNameDraft] = useState(townState.townName);
  const [subTab, setSubTab] = useState<string>('tab1');
  const [furnitureCat, setFurnitureCat] = useState<'all' | FurnitureCategory>('all');
  const [previewPetId, setPreviewPetId] = useState<string | null>(null);
  const [eggPreviewStage, setEggPreviewStage] = useState<CreatureStageIndex>(0);
  const [purchasedEggName, setPurchasedEggName] = useState<string | null>(null);
  const [guideLockSec, setGuideLockSec] = useState(0);

  useEffect(() => {
    setFeedback(spec.greeting);
    setSubTab('tab1');
    setFurnitureCat('all');
    setPreviewPetId(null);
    setEggPreviewStage(0);
    setPurchasedEggName(null);
    setGuideLockSec(0);
    setTownNameDraft(townState.townName);
  }, [buildingId, spec.greeting, townState.townName]);

  useEffect(() => {
    if (!purchasedEggName || guideLockSec <= 0) return;
    const timer = window.setTimeout(() => {
      setGuideLockSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [purchasedEggName, guideLockSec]);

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
            <div className="space-y-2.5">
              {/* Material inventory bar */}
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#B9DDD6] bg-[#EDF8F5] p-1.5 sm:grid-cols-6">
                {[
                  { id: 'mat_bamboo', label: 'Tre xanh' },
                  { id: 'mat_bamboo_shoot', label: 'Măng tươi' },
                  { id: 'mat_wood', label: 'Gỗ' },
                  { id: 'mat_stone', label: 'Đá' },
                  { id: 'mat_fossil_shell', label: 'Vỏ ốc' },
                  { id: 'mat_fossil_clam', label: 'Vỏ sò' },
                ].map((res) => (
                  <div
                    key={res.id}
                    className="flex items-center gap-1 rounded-lg border border-[#CDE6E0] bg-[#FFFDF8] px-1.5 py-1"
                  >
                    <Item3DIcon itemId={res.id} className="h-4 w-4 shrink-0" />
                    <div className="min-w-0 leading-none">
                      <p className="truncate text-[9px] font-bold text-[#4D6D66]">{res.label}</p>
                      <p className="text-[10px] font-extrabold tabular-nums text-[#2D2620]">
                        x{townState.inventory[res.id] ?? 0}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* 2 Tabs: Mua Bản Vẽ & Chế Tạo Bản Vẽ */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#E4F2EE] p-1">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setSubTab('tab1');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-extrabold transition-colors ${
                    subTab === 'tab1'
                      ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                      : 'text-[#496A63] hover:text-[#2D2620]'
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5 text-[#437C73]" />
                  <span>Mua Bản Vẽ ({BLUEPRINT_CATALOG.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setSubTab('tab2');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-extrabold transition-colors ${
                    subTab === 'tab2'
                      ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                      : 'text-[#496A63] hover:text-[#2D2620]'
                  }`}
                >
                  <Hammer className="h-3.5 w-3.5 text-[#2F855A]" />
                  <span>
                    Chế tạo bản vẽ ({townState.ownedBlueprints.length}/{BLUEPRINT_CATALOG.length})
                  </span>
                </button>
              </div>

              {subTab === 'tab1' ? (
                <div className="space-y-2">
                  {BLUEPRINT_CATALOG.map((bp) => {
                    const owned = townState.ownedBlueprints.includes(bp.id);
                    const furnItem = FURNITURE_BY_ID[bp.furnitureId];
                    return (
                      <div
                        key={bp.id}
                        className={`rounded-2xl border p-2.5 ${
                          owned
                            ? 'border-[#86CEAC] bg-[#EDF9F3]'
                            : 'border-[#CFE5DF] bg-[#FAFDFC]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl border border-[#D4E6E1] bg-[#FFFDF7]">
                            {furnItem ? (
                              <FurnitureSvgPreview item={furnItem} />
                            ) : (
                              <Wrench className="h-6 w-6 text-[#437C73]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-extrabold text-[#2D2620]">
                                  {bp.name}
                                </p>
                                <p className="mt-0.5 text-[10.5px] font-medium leading-snug text-[#5A6E69]">
                                  {bp.desc}
                                </p>
                              </div>
                              {owned ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundFX.tap();
                                    setSubTab('tab2');
                                  }}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#2B6E4A] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white active:scale-95"
                                >
                                  <Check className="h-3 w-3" />
                                  Đã mở • Chế tạo
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    spendCoin(
                                      bp.priceXu,
                                      (prev) => ({
                                        ...prev,
                                        ownedBlueprints: prev.ownedBlueprints.includes(bp.id)
                                          ? prev.ownedBlueprints
                                          : [...prev.ownedBlueprints, bp.id],
                                      }),
                                      `Meow! Đã mở khóa vĩnh viễn công thức ${bp.productName} (-${bp.priceXu} Xu). Chuyển sang mục "Chế tạo bản vẽ" để ghép đồ nhé!`,
                                    )
                                  }
                                  className="shrink-0 rounded-xl bg-[#437C73] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                                >
                                  Mua bản vẽ • {bp.priceXu} Xu
                                </button>
                              )}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-1">
                              <span className="mr-0.5 text-[9.5px] font-bold text-[#5A6E69]">
                                Công thức chế tạo:
                              </span>
                              {bp.recipe.map((ing) => (
                                <span
                                  key={ing.itemId}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#DCECE8] bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-[#2D2620]"
                                >
                                  <Item3DIcon itemId={ing.itemId} className="h-3.5 w-3.5" />
                                  {getItemDisplayName(ing.itemId)} x{ing.qty}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  {townState.ownedBlueprints.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#A6CDC5] bg-[#F2FAF8] px-4 py-6 text-center">
                      <Wrench className="mb-2 h-7 w-7 text-[#437C73]" />
                      <p className="text-xs font-extrabold text-[#2D2620]">
                        Bạn chưa sở hữu bản vẽ nào
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-[#5A6E69]">
                        Hãy mua bản vẽ ở mục &ldquo;Mua Bản Vẽ&rdquo; một lần để mở khóa công thức vĩnh viễn nhé!
                      </p>
                      <button
                        type="button"
                        onClick={() => setSubTab('tab1')}
                        className="mt-2.5 rounded-xl bg-[#437C73] px-3.5 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                      >
                        Xem Bản Vẽ ngay
                      </button>
                    </div>
                  ) : (
                    BLUEPRINT_CATALOG.map((bp) => {
                      const unlocked = townState.ownedBlueprints.includes(bp.id);
                      const furnItem = FURNITURE_BY_ID[bp.furnitureId];
                      const storedQty = townState.furnitureInventory?.[bp.furnitureId] ?? 0;
                      const placedQty = (townState.placedFurniture ?? []).filter(
                        (p) => p.catalogId === bp.furnitureId,
                      ).length;
                      const ownedTotal = storedQty + placedQty;

                      const checks = bp.recipe.map((ing) => {
                        const have = townState.inventory[ing.itemId] ?? 0;
                        return { ...ing, have, ok: have >= ing.qty };
                      });
                      const canCraft = unlocked && checks.every((c) => c.ok);

                      return (
                        <div
                          key={bp.id}
                          className={`rounded-2xl border p-2.5 ${
                            unlocked
                              ? 'border-[#C6E1DA] bg-[#F7FCFA]'
                              : 'border-[#E6E8E7] bg-[#F8F9F8] opacity-75'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="relative flex h-14 w-16 shrink-0 items-center justify-center rounded-xl border border-[#D4E6E1] bg-[#FFFDF7]">
                              {furnItem ? (
                                <FurnitureSvgPreview item={furnItem} />
                              ) : (
                                <Hammer className="h-6 w-6 text-[#437C73]" />
                              )}
                              {ownedTotal > 0 && (
                                <span className="absolute right-0.5 top-0.5 rounded bg-[#E7F3EC] px-1 py-[1px] text-[8.5px] font-extrabold text-[#2B6E4A]">
                                  x{ownedTotal}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-xs font-extrabold text-[#2D2620]">
                                    {bp.productName}
                                  </p>
                                  <p className="mt-0.5 text-[10px] font-semibold text-[#4D6D66]">
                                    {unlocked
                                      ? 'Đã học vĩnh viễn • Có thể chế tạo nhiều lần để decor nhà'
                                      : 'Chưa mở khóa bản vẽ'}
                                  </p>
                                </div>

                                {!unlocked ? (
                                  <button
                                    type="button"
                                    onClick={() => setSubTab('tab1')}
                                    className="shrink-0 rounded-xl border border-[#437C73] bg-white px-2.5 py-1 text-[10.5px] font-extrabold text-[#437C73] active:scale-95"
                                  >
                                    Mua bản vẽ
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!canCraft}
                                    onClick={() => {
                                      if (!canCraft) return;
                                      playCraftSound();
                                      onUpdateTownState((prev) => {
                                        if (!prev.ownedBlueprints.includes(bp.id)) return prev;
                                        for (const req of bp.recipe) {
                                          if ((prev.inventory[req.itemId] ?? 0) < req.qty) {
                                            return prev;
                                          }
                                        }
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
                                          furnitureInventory: {
                                            ...(prev.furnitureInventory ?? {}),
                                            [bp.furnitureId]:
                                              (prev.furnitureInventory?.[bp.furnitureId] ?? 0) + 1,
                                          },
                                          craftedProducts: {
                                            ...prev.craftedProducts,
                                            [bp.furnitureId]:
                                              (prev.craftedProducts[bp.furnitureId] ?? 0) + 1,
                                          },
                                        };
                                      });
                                      onWaveNpc('blueprint');
                                      onCraftSuccess?.();
                                      setFeedback(
                                        `Tuyệt quá! Đã chế tạo xong "${bp.productName}" vào Kho nội thất — về nhà ở Thung lũng để bày trí ngay nhé!`,
                                      );
                                    }}
                                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95 ${
                                      canCraft
                                        ? 'bg-[#2F855A]'
                                        : 'cursor-not-allowed bg-[#9BB6AE]'
                                    }`}
                                  >
                                    <Sparkles className="h-3.5 w-3.5" />
                                    {canCraft ? 'Chế tạo ngay' : 'Thiếu nguyên liệu'}
                                  </button>
                                )}
                              </div>

                              <div className="mt-2 flex flex-wrap gap-1">
                                {checks.map((ing) => (
                                  <span
                                    key={ing.itemId}
                                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9.5px] font-bold ${
                                      ing.ok
                                        ? 'border-[#86CEAC] bg-[#ECFDF5] text-[#166534]'
                                        : 'border-[#F2B8B5] bg-[#FFF5F5] text-[#9B1C1C]'
                                    }`}
                                  >
                                    <Item3DIcon itemId={ing.itemId} className="h-3.5 w-3.5" />
                                    {getItemDisplayName(ing.itemId)} {ing.have}/{ing.qty}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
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
                    Cần câu, Vợt bắt bọ &amp; Kẹp biển là trang bị vĩnh viễn mặc định (hỏng có thể sửa tại Túi đồ bằng 2 Gỗ + 2 Đá).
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

          {/* 5. TIỆM TẠP HÓA PIP (Nội thất & Thuốc đảo mây) */}
          {buildingId === 'grocery' && (
            <div className="space-y-2.5">
              {/* Top Section Tabs: Nội thất vs Thuốc đảo mây */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3E9D8] p-1">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setSubTab('tab1');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-extrabold transition-colors ${
                    subTab === 'tab1'
                      ? 'bg-[#D67A38] text-white shadow-xs'
                      : 'text-[#5A4E43] hover:text-[#2D2620]'
                  }`}
                >
                  <Armchair className="h-3.5 w-3.5" />
                  <span>Nội thất ({FURNITURE_CATALOG.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setSubTab('tab2');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-extrabold transition-colors ${
                    subTab === 'tab2'
                      ? 'bg-[#059669] text-white shadow-xs'
                      : 'text-[#5A4E43] hover:text-[#2D2620]'
                  }`}
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  <span>Thuốc đảo mây</span>
                </button>
              </div>

              {subTab === 'tab2' ? (
                <div className="space-y-2">
                  <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-[10.5px] font-semibold text-[#065F46]">
                    Danh mục riêng <strong className="font-extrabold">Thuốc đảo mây</strong>: Tinh chất quý giá giúp rút ngắn giai đoạn phát triển cho Trứng &amp; Sinh vật.
                  </div>

                  <div className="flex flex-col gap-2.5 rounded-2xl border-2 border-[#6EE7B7] bg-[#F4FBF8] p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#A7F3D0] bg-white">
                        <Item3DIcon itemId={EGG_ELIXIR_ITEM.id} className="h-12 w-12" />
                        {(townState.inventory[EGG_ELIXIR_ITEM.id] ?? 0) > 0 && (
                          <span className="absolute -right-1 -top-1 rounded-md bg-[#059669] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white">
                            x{townState.inventory[EGG_ELIXIR_ITEM.id]}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="text-xs font-extrabold text-[#2D2620]">
                            {EGG_ELIXIR_ITEM.name}
                          </h4>
                          <span className="rounded bg-[#059669] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                            +{EGG_ELIXIR_ITEM.growthBoostPct}% Tăng trưởng
                          </span>
                        </div>
                        <p className="mt-1 text-[10.5px] font-medium leading-snug text-[#4B3F35]">
                          {EGG_ELIXIR_ITEM.desc}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          spendCoin(
                            EGG_ELIXIR_ITEM.priceXu,
                            (prev) => ({
                              ...prev,
                              inventory: {
                                ...prev.inventory,
                                [EGG_ELIXIR_ITEM.id]:
                                  (prev.inventory[EGG_ELIXIR_ITEM.id] ?? 0) + 1,
                              },
                            }),
                            `Quạc quạc! Đã mua 1 ${EGG_ELIXIR_ITEM.name} (-${EGG_ELIXIR_ITEM.priceXu} Xu). Vào Điện thoại → Trứng sinh vật để cho uống nhé!`,
                          )
                        ) {
                          soundFX.sparkle();
                        }
                      }}
                      className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-[11px] font-extrabold text-white shadow-xs hover:bg-[#047857] active:scale-95"
                    >
                      <FlaskConical className="h-3.5 w-3.5" />
                      <span>Mua • {EGG_ELIXIR_ITEM.priceXu} Xu</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-[#EDD7BD] bg-[#FFF5EB] px-3 py-1.5 text-[10.5px] font-semibold text-[#8A4F22]">
                    Nội thất trang trí nhà ở Thung Lũng — Gỗ, Đá, Quặng &amp; Trái cây không bán tại cửa hàng.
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
                      (item) =>
                        !item.blueprintOnly &&
                        (furnitureCat === 'all' || item.category === furnitureCat),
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
                </>
              )}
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
                  {MOUNT_OPTIONS.filter(
                    (m) => m.id !== 'none' && (MOUNT_PRICES[m.id] ?? 0) > 0,
                  ).map((mount) => {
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

          {/* 7. TIỆM THỜI TRANG & SHOP GIÀY */}
          {buildingId === 'fashion' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#EFE6D6] p-1">
                {(
                  [
                    ['tab1', 'Áo & Quần'],
                    ['tab2', 'Set Liền Quần'],
                    ['tab3', 'Shop Giày'],
                  ] as const
                ).map(([tId, tLabel]) => (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => setSubTab(tId)}
                    className={`rounded-lg py-1 text-[11px] font-extrabold transition-colors ${
                      subTab === tId
                        ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                        : 'text-[#6B5D50] hover:text-[#2D2620]'
                    }`}
                  >
                    {tLabel}
                  </button>
                ))}
              </div>

              {subTab === 'tab1' && (
                <>
                  {(outfit.set ?? 'none') !== 'none' && (
                    <div className="flex items-center justify-between rounded-xl border border-[#FBCFE8] bg-[#FDF2F8] px-2.5 py-1.5 text-[10.5px] font-bold text-[#9E4770]">
                      <span>Đang mặc Set liền quần — chọn áo/quần rời sẽ tự tháo Set.</span>
                    </div>
                  )}
                  <div>
                    <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#5A4E43]">
                      <Shirt className="h-3.5 w-3.5 text-[#9E4770]" />
                      Kiểu Áo
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {TOP_OPTIONS.map((opt) => {
                        const unlocked = townState.unlockedTops.includes(opt.id);
                        const equipped = (outfit.set ?? 'none') === 'none' && outfit.top === opt.id;
                        const price = TOP_PRICES[opt.id] ?? 60;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              if (equipped) return;
                              if (unlocked || price <= 0) {
                                onChangeOutfit({ ...outfit, set: 'none', top: opt.id });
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
                                onChangeOutfit({ ...outfit, set: 'none', top: opt.id });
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
                            onClick={() => onChangeOutfit({ ...outfit, set: 'none', topColor: sw.color })}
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
                        const equipped = (outfit.set ?? 'none') === 'none' && outfit.bottom === opt.id;
                        const price = BOTTOM_PRICES[opt.id] ?? 55;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              if (equipped) return;
                              if (unlocked || price <= 0) {
                                onChangeOutfit({ ...outfit, set: 'none', bottom: opt.id });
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
                                onChangeOutfit({ ...outfit, set: 'none', bottom: opt.id });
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
                            onClick={() => onChangeOutfit({ ...outfit, set: 'none', bottomColor: sw.color })}
                            className={`h-5 w-5 rounded-full border-2 ${
                              outfit.bottomColor === sw.color ? 'scale-110 border-[#2D2620]' : 'border-white'
                            }`}
                            style={{ backgroundColor: sw.color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {subTab === 'tab2' && (
                <div className="space-y-2">
                  <div className="rounded-xl border border-[#E6DAC6] bg-[#FAF4E8] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#5A4E43]">
                    Set là trang phục áo liền quần thiết kế sẵn (giữ nguyên màu chuẩn, không đổi màu).
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {SET_OPTIONS.filter((s) => s.id !== 'none').map((opt) => {
                      const unlocked = (townState.unlockedSets ?? ['none']).includes(opt.id);
                      const equipped = (outfit.set ?? 'none') === opt.id;
                      const price = SET_PRICES[opt.id] ?? 380;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (unlocked) {
                              onChangeOutfit({ ...outfit, set: equipped ? 'none' : opt.id });
                              onWaveNpc('fashion');
                              setFeedback(
                                equipped
                                  ? `Đã cất ${opt.label}, quay lại mặc đồ lẻ.`
                                  : `Thanh lịch quá! Bạn đang mặc Set ${opt.label}!`,
                              );
                            } else if (
                              spendCoin(
                                price,
                                (prev) => ({
                                  ...prev,
                                  unlockedSets: Array.from(
                                    new Set([...(prev.unlockedSets ?? ['none']), opt.id]),
                                  ),
                                }),
                                `Đã mua & mặc Set ${opt.label} (-${price} Xu)!`,
                              )
                            ) {
                              onChangeOutfit({ ...outfit, set: opt.id });
                            }
                          }}
                          className={`flex flex-col items-center justify-between rounded-2xl border p-2.5 text-center active:scale-95 ${
                            equipped
                              ? 'border-[#9E4770] bg-[#FCE7F3] text-[#2D2620]'
                              : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                          }`}
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5DAC7] bg-[#FFFDF7]">
                            <SetItemIcon id={opt.id} />
                          </div>
                          <span className="mt-1.5 text-[11px] font-extrabold">{opt.label}</span>
                          <span className="mt-0.5 line-clamp-2 text-[9.5px] font-medium text-[#7A6A5B]">
                            {opt.desc}
                          </span>
                          <span
                            className={`mt-2 w-full rounded-lg py-1 text-[10px] font-extrabold text-white ${
                              equipped ? 'bg-[#9E4770]' : unlocked ? 'bg-[#469B6C]' : 'bg-[#D97706]'
                            }`}
                          >
                            {equipped ? 'Đang mặc (Bấm tháo)' : unlocked ? 'Mặc ngay' : `${price} Xu`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {subTab === 'tab3' && (
                <div className="space-y-2">
                  <div className="rounded-xl border border-[#E6DAC6] bg-[#FAF4E8] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#5A4E43]">
                    Shop Giày của Chloe: chọn đôi giày thanh lịch để phối cùng Set Công Sở hoặc đồ thường ngày.
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {SHOES_OPTIONS.filter((s) => s.id !== 'none').map((opt) => {
                      const unlocked = (townState.unlockedShoes ?? ['none']).includes(opt.id);
                      const equipped = (outfit.shoes ?? 'none') === opt.id;
                      const price = SHOES_PRICES[opt.id] ?? 220;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (unlocked) {
                              onChangeOutfit({ ...outfit, shoes: equipped ? 'none' : opt.id });
                              onWaveNpc('fashion');
                              setFeedback(
                                equipped
                                  ? `Đã đổi về giày mặc định.`
                                  : `Đã mang ${opt.label}!`,
                              );
                            } else if (
                              spendCoin(
                                price,
                                (prev) => ({
                                  ...prev,
                                  unlockedShoes: Array.from(
                                    new Set([...(prev.unlockedShoes ?? ['none']), opt.id]),
                                  ),
                                }),
                                `Chloe đã gói & mang ${opt.label} cho bạn (-${price} Xu)!`,
                              )
                            ) {
                              onChangeOutfit({ ...outfit, shoes: opt.id });
                            }
                          }}
                          className={`flex flex-col items-center justify-between rounded-2xl border p-2.5 text-center active:scale-95 ${
                            equipped
                              ? 'border-[#9E4770] bg-[#FCE7F3] text-[#2D2620]'
                              : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128]'
                          }`}
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5DAC7] bg-[#FFFDF7]">
                            <ShoesItemIcon id={opt.id} />
                          </div>
                          <span className="mt-1.5 text-[11px] font-extrabold">{opt.label}</span>
                          <span className="mt-0.5 line-clamp-2 text-[9.5px] font-medium text-[#7A6A5B]">
                            {opt.desc}
                          </span>
                          <span
                            className={`mt-2 w-full rounded-lg py-1 text-[10px] font-extrabold text-white ${
                              equipped ? 'bg-[#9E4770]' : unlocked ? 'bg-[#469B6C]' : 'bg-[#D97706]'
                            }`}
                          >
                            {equipped ? 'Đang mang (Bấm tháo)' : unlocked ? 'Mang giày' : `${price} Xu`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 8. CỬA HÀNG THÚ CƯNG */}
          {buildingId === 'pets' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EFE5D4] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('tab1');
                    setPreviewPetId(null);
                  }}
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
                  onClick={() => {
                    setSubTab('tab2');
                    setPreviewPetId(null);
                  }}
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

              {(() => {
                const activeCat = subTab === 'tab1' ? 'ground' : 'flying';
                const previewPet = PET_CATALOG.find(
                  (p) => p.id === previewPetId && p.category === activeCat,
                );
                if (!previewPet) return null;
                const isAdopted = townState.adoptedPets.includes(previewPet.id);
                const isActive = townState.activePetId === previewPet.id;
                const isFlyingCat = activeCat === 'flying';
                return (
                  <div
                    className={`rounded-2xl border p-2.5 ${
                      isFlyingCat
                        ? 'border-[#BAE6FD] bg-[#F0F9FF]'
                        : 'border-[#E6D5BE] bg-[#FFF8EE]'
                    }`}
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#2D2620]">
                          {previewPet.name}{' '}
                          <span className="text-[10px] font-bold text-[#7A6A5B]">
                            • {previewPet.speciesLabel}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[10px] font-medium text-[#5C4E41]">
                          {previewPet.trait}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewPetId(null)}
                        aria-label="Đóng xem 3D"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#5C4E41] shadow-xs active:scale-90"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <PetPreview3D petId={previewPet.id} category={previewPet.category} heightClass="h-44" />

                    <div className="mt-2 flex items-center justify-end gap-2">
                      {!isAdopted ? (
                        <button
                          type="button"
                          onClick={() =>
                            spendCoin(
                              previewPet.priceXu,
                              (prev) => ({
                                ...prev,
                                adoptedPets: [...prev.adoptedPets, previewPet.id],
                                activePetId: previewPet.id,
                              }),
                              isFlyingCat
                                ? `Hoan hô! Bé ${previewPet.name} (${previewPet.speciesLabel}) đã cất cánh đồng hành cùng bạn (-${previewPet.priceXu} Xu)!`
                                : `Hoan hô! Bé ${previewPet.name} (${previewPet.speciesLabel}) đã trở thành bạn đồng hành của bạn (-${previewPet.priceXu} Xu)!`,
                            )
                          }
                          className={`rounded-xl px-4 py-1.5 text-[11px] font-extrabold text-white active:scale-95 ${
                            isFlyingCat ? 'bg-[#0EA5E9]' : 'bg-[#56B48F]'
                          }`}
                        >
                          {previewPet.priceXu === 0
                            ? 'Nhận nuôi miễn phí'
                            : `Nhận nuôi • ${previewPet.priceXu} Xu`}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateTownState((prev) => ({
                              ...prev,
                              activePetId: isActive ? null : previewPet.id,
                            }));
                            setFeedback(
                              isActive
                                ? `Bé ${previewPet.name} đang nghỉ ngơi tại cửa hàng.`
                                : `Đã chọn ${previewPet.name} đồng hành cùng bạn!`,
                            );
                          }}
                          className={`rounded-xl px-4 py-1.5 text-[11px] font-extrabold active:scale-95 ${
                            isActive
                              ? 'bg-[#2D2620] text-white'
                              : isFlyingCat
                                ? 'border border-[#38BDF8] bg-white text-[#0369A1]'
                                : 'border border-[#56B48F] bg-white text-[#2F7D5E]'
                          }`}
                        >
                          {isActive ? 'Đang chọn đồng hành' : 'Chọn đồng hành'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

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
                          Bánh Thưởng Pet (x{PET_FOOD_PACK.qty})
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
                      const previewing = previewPetId === pet.id;
                      return (
                        <div
                          key={pet.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setPreviewPetId((prev) => (prev === pet.id ? null : pet.id))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setPreviewPetId((prev) => (prev === pet.id ? null : pet.id));
                            }
                          }}
                          className={`relative flex cursor-pointer flex-col items-center justify-between rounded-2xl border p-2 text-center transition-colors ${
                            previewing
                              ? 'border-[#F59E0B] bg-[#FFFBEB] ring-2 ring-[#FDE68A]'
                              : active
                                ? 'border-[#56B48F] bg-[#E8F6EE]'
                                : 'border-[#E6DAC6] bg-[#FAF4E8] hover:border-[#D4BE9E]'
                          }`}
                        >
                          <span className="absolute right-1.5 top-1.5 rounded bg-[#EFE6D5] px-1 py-0.5 text-[8px] font-extrabold text-[#6E5942]">
                            3D
                          </span>

                          <div className="mt-0.5 flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DAC7] bg-[#FFFDF7]">
                            <PetCatalogIcon petId={pet.id} color={pet.color} className="h-9 w-9" />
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
                              onClick={(e) => {
                                e.stopPropagation();
                                spendCoin(
                                  pet.priceXu,
                                  (prev) => ({
                                    ...prev,
                                    adoptedPets: [...prev.adoptedPets, pet.id],
                                    activePetId: pet.id,
                                  }),
                                  `Hoan hô! Bé ${pet.name} (${pet.speciesLabel}) đã trở thành bạn đồng hành của bạn (-${pet.priceXu} Xu)!`,
                                );
                              }}
                              className="mt-1.5 w-full rounded-xl bg-[#56B48F] py-1 text-[10px] font-extrabold text-white active:scale-95"
                            >
                              {pet.priceXu === 0 ? 'Miễn phí' : `${pet.priceXu} Xu`}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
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
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2">
                    <div>
                      <p className="text-[11px] font-extrabold text-[#0C4A6E]">
                        Thú cưng bay lượn Đảo Mây
                      </p>
                      <p className="text-[10px] font-semibold text-[#0369A1]">
                        Bấm vào từng bé để xoay ngắm mô hình 3D trước khi nhận nuôi nhé!
                      </p>
                    </div>
                    <Feather className="h-5 w-5 shrink-0 text-[#0284C7]" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {PET_CATALOG.filter((p) => p.category === 'flying').map((pet) => {
                      const adopted = townState.adoptedPets.includes(pet.id);
                      const active = townState.activePetId === pet.id;
                      const previewing = previewPetId === pet.id;
                      return (
                        <div
                          key={pet.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setPreviewPetId((prev) => (prev === pet.id ? null : pet.id))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setPreviewPetId((prev) => (prev === pet.id ? null : pet.id));
                            }
                          }}
                          className={`relative flex cursor-pointer flex-col items-center justify-between rounded-2xl border p-2 text-center transition-colors ${
                            previewing
                              ? 'border-[#0EA5E9] bg-[#F0F9FF] ring-2 ring-[#BAE6FD]'
                              : active
                                ? 'border-[#38BDF8] bg-[#ECFEFF]'
                                : 'border-[#DCEBF2] bg-[#F8FCFF] hover:border-[#BAE6FD]'
                          }`}
                        >
                          <span className="absolute right-1.5 top-1.5 rounded bg-[#E0F2FE] px-1 py-0.5 text-[8px] font-extrabold text-[#0369A1]">
                            3D
                          </span>

                          <div className="mt-0.5 flex h-11 w-11 items-center justify-center rounded-xl border border-[#BAE6FD] bg-[#FFFDF7]">
                            <PetCatalogIcon petId={pet.id} color={pet.color} className="h-9 w-9" />
                          </div>

                          <p className="mt-1 line-clamp-1 w-full text-[10.5px] font-extrabold text-[#2D2620]">
                            {pet.name}
                          </p>
                          <p className="line-clamp-1 w-full text-[9px] font-medium text-[#476A80]">
                            {pet.speciesLabel}
                          </p>

                          {!adopted ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                spendCoin(
                                  pet.priceXu,
                                  (prev) => ({
                                    ...prev,
                                    adoptedPets: [...prev.adoptedPets, pet.id],
                                    activePetId: pet.id,
                                  }),
                                  `Hoan hô! Bé ${pet.name} (${pet.speciesLabel}) đã cất cánh đồng hành cùng bạn (-${pet.priceXu} Xu)!`,
                                );
                              }}
                              className="mt-1.5 w-full rounded-xl bg-[#0EA5E9] py-1 text-[10px] font-extrabold text-white active:scale-95"
                            >
                              {pet.priceXu === 0 ? 'Miễn phí' : `${pet.priceXu} Xu`}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateTownState((prev) => ({
                                  ...prev,
                                  activePetId: active ? null : pet.id,
                                }));
                                setFeedback(
                                  active
                                    ? `Bé ${pet.name} đang nghỉ trên cành cây tại tiệm Ollie.`
                                    : `Đã gọi ${pet.name} bay theo đồng hành cùng bạn!`,
                                );
                              }}
                              className={`mt-1.5 w-full rounded-xl py-1 text-[10px] font-extrabold active:scale-95 ${
                                active
                                  ? 'bg-[#0C4A6E] text-white'
                                  : 'border border-[#38BDF8] bg-white text-[#0369A1]'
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
              )}
            </div>
          )}

          {/* 9. TIỆM TRỨNG SINH VẬT (MÙA 1: TRỨNG RỒNG POKE - PANEL TRỰC QUAN) */}
          {buildingId === 'creatures' && (() => {
            const egg = CREATURE_CATALOG[0];
            const owned = Boolean(townState.ownedEggs?.[egg.id]);
            const haveXu = townState.xuMay;
            const hasEnoughXu = haveXu >= EGG_STANDARD_COST.xuMay;
            const matChecks = EGG_STANDARD_COST.materials.map((m) => {
              const have = townState.inventory[m.itemId] ?? 0;
              return { ...m, have, ok: have >= m.qty };
            });
            const canBuyEgg = !owned && hasEnoughXu && matChecks.every((m) => m.ok);
            const stageInfo = egg.stages[eggPreviewStage] ?? egg.stages[0];

            const handleBuyEgg = () => {
              if (owned || !canBuyEgg) return;
              onUpdateTownState((prev) => {
                if (prev.ownedEggs?.[egg.id]) return prev;
                if (prev.xuMay < EGG_STANDARD_COST.xuMay) return prev;
                for (const req of EGG_STANDARD_COST.materials) {
                  if ((prev.inventory[req.itemId] ?? 0) < req.qty) return prev;
                }
                const nextInv = { ...prev.inventory };
                for (const req of EGG_STANDARD_COST.materials) {
                  nextInv[req.itemId] = Math.max(0, (nextInv[req.itemId] ?? 0) - req.qty);
                }
                return {
                  ...prev,
                  xuMay: prev.xuMay - EGG_STANDARD_COST.xuMay,
                  inventory: nextInv,
                  ownedEggs: {
                    ...(prev.ownedEggs ?? {}),
                    [egg.id]: createInitialOwnedEggProgress(egg.season, Date.now()),
                  },
                };
              });
              soundFX.sparkle();
              onWaveNpc('creatures');
              setFeedback(
                `Chúc mừng! Bạn đã sở hữu ${egg.eggName} (${egg.seasonLabel})! Hãy mở Điện thoại → Trứng sinh vật để chăm sóc & nâng cấp từ Trứng lên Cấp 1 → 2 → 3 nhé!`,
              );
              setPurchasedEggName(egg.eggName);
              setGuideLockSec(5);
            };

            return (
              <div className="space-y-2.5">
                {/* Compact Header + Stage Selector */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#BFE6E8] bg-[#EFFBFC] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#EA580C] px-2 py-0.5 text-[10px] font-extrabold text-white">
                      {egg.seasonLabel}
                    </span>
                    <span className="text-xs font-extrabold text-[#1E5E61]">
                      {egg.eggName} • 3 Cấp tiến hóa
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-[#0F766E]">
                    Trứng = Pet (0–2) &amp; Thú cưỡi bay (Cấp 3)
                  </span>
                </div>

                {/* Live 3D Stage Preview + Stage Buttons */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <CreaturePreview3D
                      creatureId={egg.id}
                      stage={eggPreviewStage}
                      species={species}
                      outfit={outfit}
                      mountId={egg.mountId}
                    />
                  </div>
                  <div className="flex flex-col justify-between gap-2 sm:col-span-6">
                    <div>
                      <div className="grid grid-cols-4 gap-1">
                        {egg.stages.map((st) => {
                          const active = eggPreviewStage === st.stage;
                          return (
                            <button
                              key={st.stage}
                              type="button"
                              onClick={() => {
                                soundFX.tap();
                                setEggPreviewStage(st.stage);
                              }}
                              className={`rounded-lg py-1 text-[10px] font-extrabold transition-colors ${
                                active
                                  ? 'bg-[#36979B] text-white shadow-xs'
                                  : 'border border-[#D8E7E8] bg-[#FAF4E8] text-[#4B3F35] hover:bg-[#EFE6D6]'
                              }`}
                            >
                              {st.shortLabel}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-2 rounded-xl border border-[#E6DAC6] bg-[#FAF4E8] p-2.5">
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-extrabold text-[#2D2620]">
                            {stageInfo.name}
                          </p>
                          <span
                            className="rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold text-white"
                            style={{ backgroundColor: stageInfo.accentColor }}
                          >
                            {stageInfo.roleLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-[10.5px] font-medium leading-snug text-[#5C4E41]">
                          {stageInfo.desc}
                        </p>
                      </div>
                    </div>

                    {/* 5-Material Standard Cost Grid */}
                    <div>
                      <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-[#5A4E43]">
                        Giá chuẩn 5 nguyên liệu (mọi mùa bằng giá nhau)
                      </p>
                      <div className="grid grid-cols-3 gap-1 sm:grid-cols-5">
                        <div
                          className={`rounded-lg border px-1.5 py-1 text-center ${
                            hasEnoughXu
                              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                          }`}
                        >
                          <p className="truncate text-[9px] font-bold">Xu Mây</p>
                          <p className="text-[10px] font-extrabold tabular-nums">
                            {haveXu}/{EGG_STANDARD_COST.xuMay}
                          </p>
                        </div>
                        {matChecks.map((m) => (
                          <div
                            key={m.itemId}
                            className={`rounded-lg border px-1.5 py-1 text-center ${
                              m.ok
                                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                                : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                            }`}
                          >
                            <p className="truncate text-[9px] font-bold">{m.label}</p>
                            <p className="text-[10px] font-extrabold tabular-nums">
                              {m.have}/{m.qty}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Single Clear Buy Button / Owned Banner */}
                {owned ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#34D399] bg-[#ECFDF5] px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-[#059669]" />
                      <span className="text-xs font-extrabold text-[#065F46]">
                        Bạn đã sở hữu {egg.eggName}! Vào Điện thoại → Trứng sinh vật để dùng ngay.
                      </span>
                    </div>
                    {onOpenEggsPhone && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenEggsPhone();
                        }}
                        className="rounded-xl bg-[#059669] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                      >
                        Mở Trứng Sinh Vật
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canBuyEgg}
                    onClick={handleBuyEgg}
                    className={`flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-extrabold transition ${
                      canBuyEgg
                        ? 'bg-[#EA580C] text-white shadow-md hover:bg-[#C2410C] active:scale-95'
                        : 'cursor-not-allowed bg-[#E5DAC7] text-[#8C7B6B]'
                    }`}
                  >
                    <Egg className="h-4 w-4" />
                    <span>
                      {canBuyEgg
                        ? `Mua ${egg.eggName} (${egg.seasonLabel})`
                        : 'Cần đủ 5 nguyên liệu (Xu, Gỗ, Đá, Vỏ Ốc HT, Vỏ Sò HT)'}
                    </span>
                  </button>
                )}
              </div>
            );
          })()}
        </div>
      </section>

      {/* Mandatory 5-second Celebration & Guide Overlay after buying an Egg */}
      {purchasedEggName && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1711]/60 p-4">
          <div className="w-full max-w-[390px] overflow-hidden rounded-3xl border-[3px] border-[#F59E0B] bg-[#FFFDF7] shadow-2xl">
            <div className="flex flex-col items-center bg-[#FEF3C7] px-4 py-4 text-center">
              <div className="mb-2 flex h-14 w-14 animate-bounce items-center justify-center rounded-2xl bg-[#EA580C] text-white shadow-md">
                <Sparkles className="h-8 w-8" />
              </div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                Chúc mừng mở khóa Mùa 1!
              </p>
              <h3 className="mt-0.5 font-display text-base font-extrabold text-[#431407]">
                Nhận thành công {purchasedEggName}
              </h3>
            </div>

            <div className="space-y-2.5 p-4 text-xs text-[#3B3128]">
              <p className="font-extrabold text-[#1E5E61]">
                Hướng dẫn sử dụng Trứng Sinh Vật:
              </p>
              <ul className="space-y-1.5 rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-3 text-[11.5px] font-semibold leading-snug">
                <li>
                  1. Trứng đã được gửi vào <b>Điện thoại → Trứng sinh vật</b> với đủ <b>4 trạng thái</b> (Trứng → Cấp 1 → Cấp 2 → Cấp 3).
                </li>
                <li>
                  2. <b>Trứng, Cấp 1 &amp; Cấp 2</b> là <b>Pet đi song song</b> cùng Pet thường — chạm vào để đùa/gọi lại và chỉ ăn <b>Súp Nấm</b> nấu ở Lò Súp Lửa Trại!
                </li>
                <li>
                  3. <b>Cấp 3</b> là <b>Thú cưỡi bay</b> (chỉ cưỡi được 1 thú cưỡi mỗi lần). Khi cưỡi có nút <b>Bay lên / Hạ xuống</b> và xoay hướng bằng joystick!
                </li>
              </ul>

              <button
                type="button"
                disabled={guideLockSec > 0}
                onClick={() => {
                  setPurchasedEggName(null);
                  setGuideLockSec(0);
                  if (onOpenEggsPhone) {
                    onClose();
                    onOpenEggsPhone();
                  }
                }}
                className={`w-full rounded-2xl py-2.5 text-xs font-extrabold transition ${
                  guideLockSec > 0
                    ? 'cursor-not-allowed bg-[#E5DAC7] text-[#7A6A5B]'
                    : 'bg-[#469B6C] text-white shadow-md hover:bg-[#3A845B] active:scale-95'
                }`}
              >
                {guideLockSec > 0
                  ? `Đọc hướng dẫn (${guideLockSec}s)...`
                  : 'Đóng & Xem trong Điện thoại'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
