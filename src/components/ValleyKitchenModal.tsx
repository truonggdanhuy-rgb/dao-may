import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Flame,
  Hand,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  KITCHEN_RECIPES,
  KitchenRecipeDef,
  MAX_SIMULTANEOUS_COOK_SLOTS,
  MutatedCropEntry,
  getCropById,
  getKitchenRecipe,
} from '../features/farming/farmingCatalog';
import { getItemDisplayName, TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

interface ValleyKitchenModalProps {
  open: boolean;
  onClose: () => void;
  townState: TownPlayerState;
  valleyTimeNow: number;
  onStartCookSlot: (
    recipe: KitchenRecipeDef,
    confirmedMutatedUids?: string[],
  ) => void;
  onCollectCookSlot: (slotIndex: number) => void;
  onHoldDish: (dishId: string) => void;
  onEatDish: (dishId: string) => void;
}

const VARIANT_LABEL: Record<MutatedCropEntry['variant'], string> = {
  giant: 'Khổng lồ',
  gold: 'Ánh Vàng',
  rainbow: 'Cầu Vồng',
};

export const ValleyKitchenModal: React.FC<ValleyKitchenModalProps> = ({
  open,
  onClose,
  townState,
  valleyTimeNow,
  onStartCookSlot,
  onCollectCookSlot,
  onHoldDish,
  onEatDish,
}) => {
  const [dishFilter, setDishFilter] = useState<'all' | 'sweet' | 'savory'>('all');
  const [pendingMutatedConfirm, setPendingMutatedConfirm] = useState<{
    recipe: KitchenRecipeDef;
    entries: MutatedCropEntry[];
  } | null>(null);

  const mutatedByItemId = useMemo(() => {
    const map: Record<string, MutatedCropEntry[]> = {};
    for (const entry of townState.mutatedCropBasket) {
      const crop = getCropById(entry.cropId);
      if (!crop) continue;
      const itemId = crop.harvestItemId;
      if (!map[itemId]) map[itemId] = [];
      map[itemId].push(entry);
    }
    for (const list of Object.values(map)) {
      list.sort((a, b) => a.xuValue - b.xuValue || a.weightKg - b.weightKg);
    }
    return map;
  }, [townState.mutatedCropBasket]);

  if (!open) return null;

  const handleCloseModal = () => {
    setPendingMutatedConfirm(null);
    onClose();
  };

  const resolveCookUsage = (recipe: KitchenRecipeDef) => {
    let canCook = true;
    const mutatedEntries: MutatedCropEntry[] = [];
    const usedUids = new Set<string>();

    for (const ing of recipe.ingredients) {
      const normalHave = townState.inventory[ing.itemId] ?? 0;
      const pool = (mutatedByItemId[ing.itemId] ?? []).filter(
        (m) => !usedUids.has(m.uid),
      );
      const totalHave = normalHave + pool.length;
      if (totalHave < ing.qty) {
        canCook = false;
        break;
      }
      const needMutated = Math.max(0, ing.qty - normalHave);
      if (needMutated > 0) {
        for (const picked of pool.slice(0, needMutated)) {
          usedUids.add(picked.uid);
          mutatedEntries.push(picked);
        }
      }
    }

    return { canCook, mutatedEntries };
  };

  const cookFull = townState.kitchenSlots.length >= MAX_SIMULTANEOUS_COOK_SLOTS;
  const filteredKitchenRecipes = KITCHEN_RECIPES.filter((r) =>
    dishFilter === 'all' ? true : (r.category ?? 'savory') === dishFilter,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/45 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) handleCloseModal();
      }}
    >
      <section
        aria-label="Nhà Bếp Thung Lũng"
        className="relative flex max-h-[min(86dvh,590px)] w-[min(510px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#C25E3A] bg-[#FFFDF7] shadow-2xl"
      >
        <header className="flex items-center justify-between gap-2 bg-[#C25E3A] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
              <UtensilsCrossed className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-sm font-extrabold leading-tight">
                Nhà Bếp Thung Lũng
              </h2>
              <p className="text-[10.5px] font-semibold tabular-nums text-white/90">
                Đang nấu {townState.kitchenSlots.length}/{MAX_SIMULTANEOUS_COOK_SLOTS} bếp
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Đóng nhà bếp"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Active Cooking Slots Strip */}
        <div className="border-b border-[#EFE3D0] bg-[#F7F1E8] px-3 py-2">
          <div className="grid grid-cols-3 gap-1.5">
            {[0, 1, 2].map((idx) => {
              const slot = townState.kitchenSlots[idx];
              if (!slot) {
                return (
                  <div
                    key={idx}
                    className="flex h-[54px] flex-col items-center justify-center rounded-xl border border-dashed border-[#D8C4AA] bg-[#FFFDF7]/70 text-[10px] font-bold text-[#9A8570]"
                  >
                    <Flame className="mb-0.5 h-3 w-3 opacity-50" />
                    <span>Bếp #{idx + 1} trống</span>
                  </div>
                );
              }
              const def = getKitchenRecipe(slot.recipeId);
              const totalMs = Math.max(1000, slot.finishAt - slot.startedAt);
              const remSec = Math.max(
                0,
                Math.ceil((slot.finishAt - valleyTimeNow) / 1000),
              );
              const pct = Math.max(
                0,
                Math.min(100, ((valleyTimeNow - slot.startedAt) / totalMs) * 100),
              );
              const done = valleyTimeNow >= slot.finishAt;

              return (
                <div
                  key={`${slot.recipeId}_${slot.startedAt}_${idx}`}
                  className={`flex h-[54px] flex-col justify-between rounded-xl border p-1.5 ${
                    done
                      ? 'border-[#469B6C] bg-[#ECF9F1]'
                      : 'border-[#E6B88A] bg-[#FFFDF7]'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <Item3DIcon itemId={slot.recipeId} className="h-6 w-6 shrink-0" />
                    <span className="truncate text-[9.5px] font-extrabold text-[#2D2620]">
                      {def?.name ?? getItemDisplayName(slot.recipeId)}
                    </span>
                  </div>

                  {done ? (
                    <button
                      type="button"
                      onClick={() => onCollectCookSlot(idx)}
                      className="flex w-full items-center justify-center gap-0.5 rounded-lg bg-[#469B6C] py-0.5 text-[9.5px] font-extrabold text-white active:scale-95"
                    >
                      <Check className="h-2.5 w-2.5" />
                      <span>Thu món</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EDE0CC]">
                        <div
                          className="h-full rounded-full bg-[#EA580C] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[9px] font-extrabold tabular-nums text-[#6B5D50]">
                        {remSec}s
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Recipe Body (Cooking Only) */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 rounded-xl bg-[#F3E8D8] p-1">
              {[
                { id: 'all' as const, label: `Tất cả (${KITCHEN_RECIPES.length})` },
                {
                  id: 'sweet' as const,
                  label: `Món ngọt (${KITCHEN_RECIPES.filter((r) => r.category === 'sweet').length})`,
                },
                {
                  id: 'savory' as const,
                  label: `Món chính (${KITCHEN_RECIPES.filter((r) => (r.category ?? 'savory') === 'savory').length})`,
                },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDishFilter(f.id)}
                  className={`flex-1 rounded-lg py-1 text-[10.5px] font-extrabold transition-colors ${
                    dishFilter === f.id
                      ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                      : 'text-[#6B4A35] hover:text-[#2D2620]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filteredKitchenRecipes.map((recipe) => {
                const { canCook, mutatedEntries } = resolveCookUsage(recipe);
                const dishCount = townState.dishInventory[recipe.id] ?? 0;
                const disabledCook = !canCook || cookFull;
                const isSweet = recipe.category === 'sweet';
                const usesMutated = canCook && mutatedEntries.length > 0;

                return (
                  <div
                    key={recipe.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-[#EADBC8] bg-[#FAF4E8] p-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E5D4BD] bg-[#FFFDF7]">
                        <Item3DIcon itemId={recipe.id} className="h-9 w-9" />
                        {dishCount > 0 && (
                          <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[9px] font-extrabold tabular-nums text-white">
                            x{dishCount}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1">
                          <h3 className="text-xs font-extrabold leading-tight text-[#2D2620]">
                            {recipe.name}
                          </h3>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                              isSweet
                                ? 'bg-[#FCE7F3] text-[#BE185D]'
                                : 'bg-[#FEF3C7] text-[#92400E]'
                            }`}
                          >
                            {isSweet ? 'Ngọt' : 'Mặn'}
                          </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[9.5px] font-bold tabular-nums text-[#6B5D50]">
                          <span className="flex items-center gap-1">
                            <Clock className="h-2.5 w-2.5" />
                            <span>Nấu {recipe.cookSeconds}s</span>
                          </span>
                          <span className="rounded bg-[#FEF3C7] px-1.5 py-[1px] text-[9px] font-extrabold text-[#92400E]">
                            ~{recipe.sellPriceXu} Xu
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {recipe.ingredients.map((ing) => {
                        const normalHave = townState.inventory[ing.itemId] ?? 0;
                        const mutatedCount = (mutatedByItemId[ing.itemId] ?? []).length;
                        const normalOk = normalHave >= ing.qty;
                        const fallbackOk = !normalOk && normalHave + mutatedCount >= ing.qty;
                        const needMutated = Math.max(0, ing.qty - normalHave);

                        return (
                          <span
                            key={ing.itemId}
                            title={
                              fallbackOk
                                ? 'Thiếu nông sản thường, sẽ cần dùng thêm nông sản đột biến'
                                : undefined
                            }
                            className={`rounded-md border px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums ${
                              normalOk
                                ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#236544]'
                                : fallbackOk
                                  ? 'border-[#E6B88A] bg-[#FEF3C7] text-[#92400E]'
                                  : 'border-[#F2C6C6] bg-[#FDF2F2] text-[#A43232]'
                            }`}
                          >
                            {getItemDisplayName(ing.itemId)}{' '}
                            {normalOk
                              ? `${normalHave}/${ing.qty}`
                              : fallbackOk
                                ? `${normalHave}+${needMutated} ĐB/${ing.qty}`
                                : `${normalHave + mutatedCount}/${ing.qty}`}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={disabledCook}
                        onClick={() => {
                          if (mutatedEntries.length > 0) {
                            setPendingMutatedConfirm({
                              recipe,
                              entries: mutatedEntries,
                            });
                          } else {
                            onStartCookSlot(recipe, []);
                          }
                        }}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                          !disabledCook
                            ? usesMutated
                              ? 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-95'
                              : 'bg-[#C25E3A] text-white hover:bg-[#AA4F2E] active:scale-95'
                            : 'cursor-not-allowed bg-[#E7DAC7] text-[#948371]'
                        }`}
                      >
                        {usesMutated ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <Sparkles className="h-3 w-3" />
                        )}
                        <span>
                          {cookFull && canCook
                            ? 'Đầy bếp'
                            : usesMutated
                              ? `Nấu (Dùng ĐB)`
                              : `Nấu (${recipe.cookSeconds}s)`}
                        </span>
                      </button>

                      {dishCount > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => onHoldDish(recipe.id)}
                            title="Cầm 3D"
                            aria-label="Cầm món trên tay"
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-[#84C5A1] bg-[#E8F6EE] text-[#226444] active:scale-95"
                          >
                            <Hand className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEatDish(recipe.id)}
                            className="rounded-xl border border-[#E6B88A] bg-[#FEF3C7] px-2.5 py-1 text-[10.5px] font-extrabold text-[#92400E] active:scale-95"
                          >
                            Ăn
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Warning Confirmation Overlay when normal crops are insufficient and mutated crops must be used */}
        {pendingMutatedConfirm && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Xác nhận dùng nông sản đột biến"
            className="absolute inset-0 z-10 flex items-center justify-center bg-[#2D2620]/60 p-4 backdrop-blur-[1px]"
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) setPendingMutatedConfirm(null);
            }}
          >
            <div className="w-full max-w-[390px] rounded-2xl border-2 border-[#D97706] bg-[#FFFDF7] p-4 shadow-2xl">
              <div className="flex items-start gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#2D2620]">
                    Cảnh báo dùng nông sản đột biến
                  </h3>
                  <p className="mt-1 text-[11px] font-semibold leading-snug text-[#5C4E41]">
                    Nông sản thường không đủ cho món{' '}
                    <span className="font-extrabold text-[#2D2620]">
                      {pendingMutatedConfirm.recipe.name}
                    </span>
                    . Nếu xác nhận nấu, bếp sẽ tiêu thụ{' '}
                    <span className="font-extrabold text-[#B45309]">
                      {pendingMutatedConfirm.entries.length} nông sản đột biến
                    </span>{' '}
                    trong Giỏ Vườn:
                  </p>
                </div>
              </div>

              <div className="mt-3 max-h-[150px] space-y-1.5 overflow-y-auto rounded-xl border border-[#EADBC8] bg-[#FAF4E8] p-2">
                {pendingMutatedConfirm.entries.map((entry) => (
                  <div
                    key={entry.uid}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#FFFDF7] px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-extrabold text-[#2D2620]">
                        {entry.name}
                      </p>
                      <p className="text-[10px] font-bold text-[#92400E]">
                        {VARIANT_LABEL[entry.variant]} · {entry.weightKg.toFixed(1)} kg
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-[#B45309]">
                      {entry.xuValue} Xu
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-2 text-[10px] font-semibold text-[#7A6856]">
                Gợi ý: Bạn có thể huỷ và bán các cây đột biến này cho Bác Tom để nhận Xu.
              </p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingMutatedConfirm(null)}
                  className="flex-1 rounded-xl border border-[#D8C4AA] bg-[#F7F1E8] py-2 text-xs font-extrabold text-[#5C4E41] hover:bg-[#EFE3D0] active:scale-95"
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { recipe, entries } = pendingMutatedConfirm;
                    setPendingMutatedConfirm(null);
                    onStartCookSlot(
                      recipe,
                      entries.map((e) => e.uid),
                    );
                  }}
                  className="flex-1 rounded-xl bg-[#D97706] py-2 text-xs font-extrabold text-white hover:bg-[#B45309] active:scale-95"
                >
                  Xác nhận nấu
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

