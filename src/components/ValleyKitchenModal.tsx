import React, { useState } from 'react';
import {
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
  getKitchenRecipe,
} from '../features/farming/farmingCatalog';
import { getItemDisplayName, TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

interface ValleyKitchenModalProps {
  open: boolean;
  onClose: () => void;
  townState: TownPlayerState;
  valleyTimeNow: number;
  onStartCookSlot: (recipe: KitchenRecipeDef) => void;
  onCollectCookSlot: (slotIndex: number) => void;
  onHoldDish: (dishId: string) => void;
  onEatDish: (dishId: string) => void;
}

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

  if (!open) return null;

  const cookFull = townState.kitchenSlots.length >= MAX_SIMULTANEOUS_COOK_SLOTS;
  const filteredKitchenRecipes = KITCHEN_RECIPES.filter((r) =>
    dishFilter === 'all' ? true : (r.category ?? 'savory') === dishFilter,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/45 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Nhà Bếp Thung Lũng"
        className="flex max-h-[min(86dvh,590px)] w-[min(510px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#C25E3A] bg-[#FFFDF7] shadow-2xl"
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
            onClick={onClose}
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
                const canCook = recipe.ingredients.every(
                  (ing) => (townState.inventory[ing.itemId] ?? 0) >= ing.qty,
                );
                const dishCount = townState.dishInventory[recipe.id] ?? 0;
                const disabledCook = !canCook || cookFull;
                const isSweet = recipe.category === 'sweet';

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
                        <p className="mt-0.5 flex items-center gap-1 text-[9.5px] font-bold tabular-nums text-[#6B5D50]">
                          <Clock className="h-2.5 w-2.5" />
                          <span>Nấu {recipe.cookSeconds}s</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {recipe.ingredients.map((ing) => {
                        const have = townState.inventory[ing.itemId] ?? 0;
                        const ok = have >= ing.qty;
                        return (
                          <span
                            key={ing.itemId}
                            className={`rounded-md border px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums ${
                              ok
                                ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#236544]'
                                : 'border-[#F2C6C6] bg-[#FDF2F2] text-[#A43232]'
                            }`}
                          >
                            {getItemDisplayName(ing.itemId)} {have}/{ing.qty}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={disabledCook}
                        onClick={() => onStartCookSlot(recipe)}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                          !disabledCook
                            ? 'bg-[#C25E3A] text-white hover:bg-[#AA4F2E] active:scale-95'
                            : 'cursor-not-allowed bg-[#E7DAC7] text-[#948371]'
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>{cookFull && canCook ? 'Đầy bếp' : `Nấu (${recipe.cookSeconds}s)`}</span>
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
      </section>
    </div>
  );
};
