import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Clock, Cog, Sparkles, X } from 'lucide-react';
import {
  ARTISAN_RECIPES,
  ArtisanRecipeDef,
  FLOWER_ITEM_IDS,
  MAX_ARTISAN_SLOTS,
  MutatedCropEntry,
  getArtisanRecipe,
  getCropByHarvestItemId,
  getCropById,
} from '../features/farming/farmingCatalog';
import { getItemDisplayName, TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

interface ValleyArtisanModalProps {
  open: boolean;
  onClose: () => void;
  townState: TownPlayerState;
  valleyTimeNow: number;
  onStartArtisanSlot: (
    recipe: ArtisanRecipeDef,
    confirmedMutatedUids?: string[],
  ) => void;
  onCollectArtisanSlot: (slotIndex: number) => void;
}

export const ValleyArtisanModal: React.FC<ValleyArtisanModalProps> = ({
  open,
  onClose,
  townState,
  valleyTimeNow,
  onStartArtisanSlot,
  onCollectArtisanSlot,
}) => {
  const [confirmRecipe, setConfirmRecipe] = useState<{
    recipe: ArtisanRecipeDef;
    mutatedToUse: MutatedCropEntry[];
  } | null>(null);

  const mutatedByHarvestId = useMemo(() => {
    const map = new Map<string, MutatedCropEntry[]>();
    for (const m of townState.mutatedCropBasket) {
      const def = getCropById(m.cropId);
      if (!def) continue;
      const arr = map.get(def.harvestItemId) ?? [];
      arr.push(m);
      map.set(def.harvestItemId, arr);
    }
    return map;
  }, [townState.mutatedCropBasket]);

  const flowerMutatedList = useMemo(() => {
    const list: MutatedCropEntry[] = [];
    for (const fid of FLOWER_ITEM_IDS) {
      const arr = mutatedByHarvestId.get(fid);
      if (arr) list.push(...arr);
    }
    return list;
  }, [mutatedByHarvestId]);

  if (!open) return null;

  const normalFlowers = FLOWER_ITEM_IDS.reduce(
    (sum, id) => sum + (townState.inventory[id] ?? 0),
    0,
  );
  const slotsFull = townState.artisanSlots.length >= MAX_ARTISAN_SLOTS;

  const evaluateArtisanIngredients = (recipe: ArtisanRecipeDef) => {
    let canMake = true;
    const mutatedUsed: MutatedCropEntry[] = [];

    for (const ing of recipe.ingredients) {
      if (ing.anyFlower) {
        if (normalFlowers + flowerMutatedList.length < ing.qty) {
          canMake = false;
          break;
        }
        const needMutated = Math.max(0, ing.qty - normalFlowers);
        if (needMutated > 0) {
          mutatedUsed.push(...flowerMutatedList.slice(0, needMutated));
        }
      } else {
        const normalHave = townState.inventory[ing.itemId] ?? 0;
        const mutList = mutatedByHarvestId.get(ing.itemId) ?? [];
        if (normalHave + mutList.length < ing.qty) {
          canMake = false;
          break;
        }
        const needMutated = Math.max(0, ing.qty - normalHave);
        if (needMutated > 0) {
          mutatedUsed.push(...mutList.slice(0, needMutated));
        }
      }
    }

    return { canMake, mutatedUsed };
  };

  const handleRequestArtisan = (recipe: ArtisanRecipeDef) => {
    const { canMake, mutatedUsed } = evaluateArtisanIngredients(recipe);
    if (!canMake || slotsFull) return;
    if (mutatedUsed.length > 0) {
      setConfirmRecipe({ recipe, mutatedToUse: mutatedUsed });
      return;
    }
    onStartArtisanSlot(recipe, []);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/35 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmRecipe(null);
          onClose();
        }
      }}
    >
      <section
        aria-label="Xưởng Chế Biến Nông Sản"
        className="relative flex max-h-[min(86dvh,600px)] w-[min(470px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#9353B8] bg-[#FFFDF7] shadow-2xl"
      >
        <header className="flex items-center justify-between gap-2 bg-[#9353B8] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
              <Cog className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-sm font-extrabold leading-tight">
                Xưởng Chế Biến
              </h2>
              <p className="text-[10.5px] font-semibold text-white/90">
                Máy ép &amp; cối xay ({MAX_ARTISAN_SLOTS} ô)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F3E8FF] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#6B21A8]">
              {townState.artisanSlots.length}/{MAX_ARTISAN_SLOTS} máy
            </span>
            <button
              type="button"
              onClick={() => {
                setConfirmRecipe(null);
                onClose();
              }}
              aria-label="Đóng xưởng chế biến"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* 3 Artisan Machine Slots */}
        <div className="border-b border-[#EADBF4] bg-[#F7F1FC] px-3 py-2.5">
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((idx) => {
              const slot = townState.artisanSlots[idx];
              if (!slot) {
                return (
                  <div
                    key={idx}
                    className="flex h-[68px] flex-col items-center justify-center rounded-xl border border-dashed border-[#D3BBE6] bg-[#FFFDF7]/75 text-[10px] font-bold text-[#8E73A3]"
                  >
                    <Cog className="mb-0.5 h-3.5 w-3.5 opacity-60" />
                    <span>Máy #{idx + 1} trống</span>
                  </div>
                );
              }
              const r = getArtisanRecipe(slot.recipeId);
              const totalMs = Math.max(1000, slot.finishAt - slot.startedAt);
              const remSec = Math.max(0, Math.ceil((slot.finishAt - valleyTimeNow) / 1000));
              const pct = Math.max(
                0,
                Math.min(100, ((valleyTimeNow - slot.startedAt) / totalMs) * 100),
              );
              const done = valleyTimeNow >= slot.finishAt;

              return (
                <div
                  key={`${slot.recipeId}_${slot.startedAt}_${idx}`}
                  className={`flex h-[68px] flex-col justify-between rounded-xl border p-1.5 ${
                    done
                      ? 'border-[#469B6C] bg-[#ECF9F1]'
                      : 'border-[#CEAAE8] bg-[#FFFDF7]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Item3DIcon itemId={slot.recipeId} className="h-7 w-7 shrink-0" />
                    <span className="line-clamp-1 text-[9.5px] font-extrabold text-[#2D2620]">
                      {r?.name ?? getItemDisplayName(slot.recipeId)}
                    </span>
                  </div>

                  {done ? (
                    <button
                      type="button"
                      onClick={() => onCollectArtisanSlot(idx)}
                      className="flex w-full items-center justify-center gap-1 rounded-lg bg-[#469B6C] py-1 text-[10px] font-extrabold text-white active:scale-95"
                    >
                      <Check className="h-3 w-3" />
                      <span>Thu phẩm</span>
                    </button>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[9px] font-extrabold tabular-nums text-[#6B21A8]">
                        <span>Đang ép</span>
                        <span>{remSec}s</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EADBF4]">
                        <div
                          className="h-full rounded-full bg-[#9353B8] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
          {ARTISAN_RECIPES.map((recipe) => {
            const { canMake, mutatedUsed } = evaluateArtisanIngredients(recipe);
            const usesMutated = mutatedUsed.length > 0;
            const ownedCount = townState.inventory[recipe.id] ?? 0;
            const disabledMake = !canMake || slotsFull;

            return (
              <div
                key={recipe.id}
                className="flex items-start gap-2.5 rounded-2xl border-2 border-[#E6D9F0] bg-[#FAF6FE] p-2.5 shadow-xs"
              >
                <div className="relative flex h-15 w-15 shrink-0 items-center justify-center rounded-2xl border border-[#DECBE8] bg-[#FFFDF7]">
                  <Item3DIcon itemId={recipe.id} className="h-13 w-13" />
                  {ownedCount > 0 && (
                    <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
                      x{ownedCount}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <div>
                      <h3 className="text-xs font-extrabold text-[#2D2620]">
                        {recipe.name}
                      </h3>
                      <p className="text-[10px] font-bold text-[#7B4B9E]">
                        {recipe.machineLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-[#EFE5F8] px-1.5 py-0.5 text-[9.5px] font-extrabold tabular-nums text-[#6B21A8]">
                        <Clock className="h-2.5 w-2.5" />
                        {recipe.processSeconds}s
                      </span>
                    </div>
                  </div>

                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {recipe.ingredients.map((ing) => {
                      const normalHave = ing.anyFlower
                        ? normalFlowers
                        : (townState.inventory[ing.itemId] ?? 0);
                      const mutHave = ing.anyFlower
                        ? flowerMutatedList.length
                        : (mutatedByHarvestId.get(ing.itemId)?.length ?? 0);
                      const totalHave = normalHave + mutHave;
                      const ok = totalHave >= ing.qty;
                      const fallbackToMutated = normalHave < ing.qty && ok;
                      const label = ing.anyFlower
                        ? 'Hoa bất kỳ'
                        : getItemDisplayName(ing.itemId);
                      const hasCropDef = ing.anyFlower || Boolean(getCropByHarvestItemId(ing.itemId));

                      return (
                        <span
                          key={ing.itemId}
                          className={`inline-flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[10px] font-bold ${
                            fallbackToMutated
                              ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                              : ok
                                ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#236544]'
                                : 'border-[#F2C6C6] bg-[#FDF2F2] text-[#A43232]'
                          }`}
                        >
                          <span className="max-w-[115px] truncate">{label}</span>
                          <span className="tabular-nums">
                            ({totalHave}/{ing.qty}
                            {hasCropDef && mutHave > 0 ? ` · ${mutHave} đột biến` : ''})
                          </span>
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={disabledMake}
                      onClick={() => handleRequestArtisan(recipe)}
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold shadow-xs transition-transform ${
                        !disabledMake
                          ? usesMutated
                            ? 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-95'
                            : 'bg-[#9353B8] text-white hover:bg-[#7A3F9E] active:scale-95'
                          : 'cursor-not-allowed bg-[#E5DCEB] text-[#8E7D9A]'
                      }`}
                    >
                      {usesMutated ? (
                        <AlertTriangle className="h-3 w-3" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      <span>
                        {slotsFull && canMake
                          ? 'Máy đầy (3/3)'
                          : usesMutated
                            ? `Dùng cây đột biến (${recipe.processSeconds}s)`
                            : `Chế biến (${recipe.processSeconds}s)`}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Confirmation overlay when Artisan Recipe needs Mutated Crops/Flowers */}
        {confirmRecipe && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#2D2620]/55 p-4">
            <div className="w-full max-w-[360px] rounded-2xl border-2 border-[#D97706] bg-[#FFFDF7] p-4 shadow-2xl">
              <div className="flex items-start gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-xs font-extrabold text-[#2D2620]">
                    Xác nhận dùng nông sản đột biến
                  </h3>
                  <p className="mt-1 text-[11px] font-medium leading-relaxed text-[#5A4E43]">
                    Nguyên liệu thường đã hết! Chế biến{' '}
                    <strong>{confirmRecipe.recipe.name}</strong> sẽ dùng:
                  </p>
                </div>
              </div>

              <div className="mt-2.5 space-y-1 rounded-xl bg-[#FEF6E8] p-2.5 text-[11px] font-bold text-[#7C4B1C]">
                {confirmRecipe.mutatedToUse.map((m) => (
                  <div key={m.uid} className="flex items-center justify-between">
                    <span>
                      • {m.name} (
                      {m.variant === 'rainbow'
                        ? 'Cầu vồng'
                        : m.variant === 'gold'
                          ? 'Vàng'
                          : 'Khổng lồ'}
                      )
                    </span>
                    <span className="tabular-nums text-[#B45309]">
                      Giá bán: {m.xuValue} Xu
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmRecipe(null)}
                  className="rounded-xl bg-[#EFE6D8] py-2 text-xs font-extrabold text-[#5A4E43] active:scale-95"
                >
                  Hủy để giữ lại
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onStartArtisanSlot(
                      confirmRecipe.recipe,
                      confirmRecipe.mutatedToUse.map((m) => m.uid),
                    );
                    setConfirmRecipe(null);
                  }}
                  className="rounded-xl bg-[#D97706] py-2 text-xs font-extrabold text-white active:scale-95"
                >
                  Xác nhận chế biến
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
