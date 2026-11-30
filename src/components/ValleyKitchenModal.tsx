import React from 'react';
import { Flame, Hand, Heart, Sparkles, UtensilsCrossed, X, Zap } from 'lucide-react';
import { KITCHEN_RECIPES, KitchenRecipeDef } from '../features/farming/farmingCatalog';
import { getItemDisplayName, TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

interface ValleyKitchenModalProps {
  open: boolean;
  onClose: () => void;
  townState: TownPlayerState;
  onCookRecipe: (recipe: KitchenRecipeDef) => void;
  onHoldDish: (dishId: string) => void;
  onEatDish: (dishId: string) => void;
}

export const ValleyKitchenModal: React.FC<ValleyKitchenModalProps> = ({
  open,
  onClose,
  townState,
  onCookRecipe,
  onHoldDish,
  onEatDish,
}) => {
  if (!open) return null;

  const totalDishes = Object.values(townState.dishInventory).reduce(
    (sum, n) => sum + (n > 0 ? n : 0),
    0,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/35 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Nhà Bếp Thung Lũng"
        className="flex max-h-[min(86dvh,580px)] w-[min(470px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#C25E3A] bg-[#FFFDF7] shadow-2xl"
      >
        <header className="flex items-center justify-between gap-2 bg-[#C25E3A] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
              <UtensilsCrossed className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-sm font-extrabold leading-tight">
                Nhà Bếp Thung Lũng
              </h2>
              <p className="text-[10.5px] font-semibold text-white/85">
                Nấu ăn miễn phí • Món 3D cầm tay
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
              <Flame className="h-3 w-3 text-[#EA580C]" />
              {totalDishes} món
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng nhà bếp"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="border-b border-[#EFE3D0] bg-[#FAF1E4] px-3.5 py-2 text-[11px] font-semibold text-[#6B4A35]">
          Chọn công thức từ nguyên liệu nông trại để nấu thành phẩm 3D. Món nấu xong có thể <b>cầm trên tay</b> hoặc <b>ăn để hồi sức</b>!
        </div>

        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3">
          {KITCHEN_RECIPES.map((recipe) => {
            const canCook = recipe.ingredients.every(
              (ing) => (townState.inventory[ing.itemId] ?? 0) >= ing.qty,
            );
            const dishCount = townState.dishInventory[recipe.id] ?? 0;

            return (
              <div
                key={recipe.id}
                className="flex items-start gap-2.5 rounded-2xl border-2 border-[#EADBC8] bg-[#FAF4E8] p-2.5 shadow-xs"
              >
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#E5D4BD] bg-[#FFFDF7]">
                  <Item3DIcon itemId={recipe.id} className="h-14 w-14" />
                  {dishCount > 0 && (
                    <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
                      x{dishCount}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <h3 className="text-xs font-extrabold text-[#2D2620]">
                      {recipe.name}
                    </h3>
                    <div className="flex items-center gap-1">
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-[#E8F6EE] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#2B7A57]">
                        <Zap className="h-2.5 w-2.5" />+{recipe.energyGain}
                      </span>
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-[#FCE7F3] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#BE185D]">
                        <Heart className="h-2.5 w-2.5" />+{recipe.happinessGain}
                      </span>
                    </div>
                  </div>

                  <p className="mt-0.5 text-[10.5px] leading-snug text-[#6B5D50]">
                    {recipe.desc}
                  </p>

                  {/* Ingredient chips */}
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {recipe.ingredients.map((ing) => {
                      const have = townState.inventory[ing.itemId] ?? 0;
                      const ok = have >= ing.qty;
                      return (
                        <span
                          key={ing.itemId}
                          className={`inline-flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[10px] font-bold ${
                            ok
                              ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#236544]'
                              : 'border-[#F2C6C6] bg-[#FDF2F2] text-[#A43232]'
                          }`}
                        >
                          <span className="truncate max-w-[110px]">
                            {getItemDisplayName(ing.itemId)}
                          </span>
                          <span className="tabular-nums">
                            ({have}/{ing.qty})
                          </span>
                        </span>
                      );
                    })}
                  </div>

                  {/* Actions */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!canCook}
                      onClick={() => onCookRecipe(recipe)}
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold shadow-xs transition-transform ${
                        canCook
                          ? 'bg-[#C25E3A] text-white hover:bg-[#AA4F2E] active:scale-95'
                          : 'cursor-not-allowed bg-[#E7DAC7] text-[#948371]'
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Nấu món</span>
                    </button>

                    {dishCount > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => onHoldDish(recipe.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#84C5A1] bg-[#E8F6EE] px-2.5 py-1.5 text-[11px] font-extrabold text-[#226444] hover:bg-[#D5EEDF] active:scale-95"
                        >
                          <Hand className="h-3 w-3" />
                          <span>Cầm 3D</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEatDish(recipe.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#E6B88A] bg-[#FEF3C7] px-2.5 py-1.5 text-[11px] font-extrabold text-[#92400E] hover:bg-[#FDE68A] active:scale-95"
                        >
                          <UtensilsCrossed className="h-3 w-3" />
                          <span>Ăn</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
