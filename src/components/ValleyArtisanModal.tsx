import React from 'react';
import {
  Check,
  Clock,
  Cog,
  Heart,
  Sparkles,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react';
import {
  ARTISAN_RECIPES,
  ArtisanRecipeDef,
  FLOWER_ITEM_IDS,
  MAX_ARTISAN_SLOTS,
  getArtisanRecipe,
} from '../features/farming/farmingCatalog';
import { getItemDisplayName, TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

interface ValleyArtisanModalProps {
  open: boolean;
  onClose: () => void;
  townState: TownPlayerState;
  valleyTimeNow: number;
  onStartArtisanSlot: (recipe: ArtisanRecipeDef) => void;
  onCollectArtisanSlot: (slotIndex: number) => void;
  onEatArtisan: (artId: string) => void;
}

export const ValleyArtisanModal: React.FC<ValleyArtisanModalProps> = ({
  open,
  onClose,
  townState,
  valleyTimeNow,
  onStartArtisanSlot,
  onCollectArtisanSlot,
  onEatArtisan,
}) => {
  if (!open) return null;

  const totalFlowers = FLOWER_ITEM_IDS.reduce(
    (sum, id) => sum + (townState.inventory[id] ?? 0),
    0,
  );
  const slotsFull = townState.artisanSlots.length >= MAX_ARTISAN_SLOTS;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/35 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Xưởng Chế Biến Nông Sản"
        className="flex max-h-[min(86dvh,600px)] w-[min(470px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#9353B8] bg-[#FFFDF7] shadow-2xl"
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
                Máy ép & cối xay ({MAX_ARTISAN_SLOTS} ô)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F3E8FF] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#6B21A8]">
              {townState.artisanSlots.length}/{MAX_ARTISAN_SLOTS} máy
            </span>
            <button
              type="button"
              onClick={onClose}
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
            const canMake = recipe.ingredients.every((ing) =>
              ing.anyFlower
                ? totalFlowers >= ing.qty
                : (townState.inventory[ing.itemId] ?? 0) >= ing.qty,
            );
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
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-[#E8F6EE] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#2B7A57]">
                        <Zap className="h-2.5 w-2.5" />+{recipe.energyGain}
                      </span>
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-[#FCE7F3] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#BE185D]">
                        <Heart className="h-2.5 w-2.5" />+{recipe.happinessGain}
                      </span>
                    </div>
                  </div>

                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {recipe.ingredients.map((ing) => {
                      const have = ing.anyFlower
                        ? totalFlowers
                        : (townState.inventory[ing.itemId] ?? 0);
                      const ok = have >= ing.qty;
                      const label = ing.anyFlower
                        ? 'Hoa bất kỳ'
                        : getItemDisplayName(ing.itemId);
                      return (
                        <span
                          key={ing.itemId}
                          className={`inline-flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[10px] font-bold ${
                            ok
                              ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#236544]'
                              : 'border-[#F2C6C6] bg-[#FDF2F2] text-[#A43232]'
                          }`}
                        >
                          <span className="max-w-[115px] truncate">{label}</span>
                          <span className="tabular-nums">
                            ({have}/{ing.qty})
                          </span>
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={disabledMake}
                      onClick={() => onStartArtisanSlot(recipe)}
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold shadow-xs transition-transform ${
                        !disabledMake
                          ? 'bg-[#9353B8] text-white hover:bg-[#7A3F9E] active:scale-95'
                          : 'cursor-not-allowed bg-[#E5DCEB] text-[#8E7D9A]'
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>
                        {slotsFull && canMake
                          ? 'Máy đầy (3/3)'
                          : `Chế biến (${recipe.processSeconds}s)`}
                      </span>
                    </button>

                    {ownedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onEatArtisan(recipe.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E6B88A] bg-[#FEF3C7] px-2.5 py-1.5 text-[11px] font-extrabold text-[#92400E] hover:bg-[#FDE68A] active:scale-95"
                      >
                        <UtensilsCrossed className="h-3 w-3" />
                        <span>Ăn</span>
                      </button>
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
