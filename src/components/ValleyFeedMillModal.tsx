import React from 'react';
import { Check, Clock, Cog, Sparkles, Wheat, X } from 'lucide-react';
import {
  FEED_MILL_RECIPES,
  FeedMillRecipeDef,
  MAX_FEED_MILL_SLOTS,
  getFeedMillRecipe,
} from '../features/farming/farmingCatalog';
import { getItemDisplayName, TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

interface ValleyFeedMillModalProps {
  open: boolean;
  onClose: () => void;
  townState: TownPlayerState;
  valleyTimeNow: number;
  onStartFeedMillSlot: (recipe: FeedMillRecipeDef) => void;
  onCollectFeedMillSlot: (slotIndex: number) => void;
}

export const ValleyFeedMillModal: React.FC<ValleyFeedMillModalProps> = ({
  open,
  onClose,
  townState,
  valleyTimeNow,
  onStartFeedMillSlot,
  onCollectFeedMillSlot,
}) => {
  if (!open) return null;

  const feedOwned = townState.inventory.item_animal_feed ?? 0;
  const slotsFull = townState.feedMillSlots.length >= MAX_FEED_MILL_SLOTS;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/40 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Máy Làm Thức Ăn Chăn Nuôi"
        className="flex max-h-[min(86dvh,590px)] w-[min(470px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#4E9653] bg-[#FFFDF7] shadow-2xl"
      >
        <header className="flex items-center justify-between gap-2 bg-[#4E9653] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
              <Wheat className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-sm font-extrabold leading-tight">
                Máy Thức Ăn Chăn Nuôi
              </h2>
              <p className="text-[10.5px] font-semibold text-white/90">
                Xay nông sản thành cám cho Bò, Gà & Cừu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECF9F1] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#1E5E42]">
              Đang có x{feedOwned}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng máy làm thức ăn"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* 3 Feed Mill Queue Slots */}
        <div className="border-b border-[#DCEBD5] bg-[#F2F8EE] px-3 py-2.5">
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((idx) => {
              const slot = townState.feedMillSlots[idx];
              if (!slot) {
                return (
                  <div
                    key={idx}
                    className="flex h-[68px] flex-col items-center justify-center rounded-xl border border-dashed border-[#BED9B4] bg-[#FFFDF7]/75 text-[10px] font-bold text-[#6F8D65]"
                  >
                    <Cog className="mb-0.5 h-3.5 w-3.5 opacity-60" />
                    <span>Khoang #{idx + 1} trống</span>
                  </div>
                );
              }
              const r = getFeedMillRecipe(slot.recipeId);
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
                  className={`flex h-[68px] flex-col justify-between rounded-xl border p-1.5 ${
                    done
                      ? 'border-[#469B6C] bg-[#ECF9F1]'
                      : 'border-[#B6DAB0] bg-[#FFFDF7]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Item3DIcon itemId="item_animal_feed" className="h-7 w-7 shrink-0" />
                    <span className="line-clamp-1 text-[9.5px] font-extrabold text-[#2D2620]">
                      +{r?.yieldQty ?? 2} Thức ăn
                    </span>
                  </div>

                  {done ? (
                    <button
                      type="button"
                      onClick={() => onCollectFeedMillSlot(idx)}
                      className="flex w-full items-center justify-center gap-1 rounded-lg bg-[#469B6C] py-1 text-[10px] font-extrabold text-white active:scale-95"
                    >
                      <Check className="h-3 w-3" />
                      <span>Thu cám</span>
                    </button>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[9px] font-extrabold tabular-nums text-[#2E6B38]">
                        <span>Đang xay</span>
                        <span>{remSec}s</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCEBD5]">
                        <div
                          className="h-full rounded-full bg-[#4E9653] transition-all"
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
          <p className="rounded-xl bg-[#EEF6EA] px-3 py-1.5 text-[10.5px] font-bold text-[#346137]">
            Cho cây trồng vào máy để tự sản xuất Thức ăn chăn nuôi, hoặc mua nhanh bằng Xu Mây ở Quầy Bác Tom.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {FEED_MILL_RECIPES.map((recipe) => {
              const have = townState.inventory[recipe.cropItemId] ?? 0;
              const needQty = recipe.cropQty;
              const canMake = have >= needQty;
              const disabledMake = !canMake || slotsFull;

              return (
                <div
                  key={recipe.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-[#D4E4CA] bg-[#F7FBF3] p-2.5 shadow-2xs"
                >
                  <div className="flex items-center gap-2">
                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#CFE0C2] bg-[#FFFDF7]">
                      <Item3DIcon
                        itemId={recipe.cropItemId}
                        className="h-9 w-9"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-xs font-extrabold text-[#2D2620]">
                        {recipe.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-bold tabular-nums text-[#3E6B42]">
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="h-2.5 w-2.5" />
                          {recipe.processSeconds}s
                        </span>
                        <span>·</span>
                        <span>+{recipe.yieldQty} Thức ăn</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums ${
                        canMake
                          ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#236544]'
                          : 'border-[#F2C6C6] bg-[#FDF2F2] text-[#A43232]'
                      }`}
                    >
                      {getItemDisplayName(recipe.cropItemId)} {have}/{needQty}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={disabledMake}
                    onClick={() => onStartFeedMillSlot(recipe)}
                    className={`flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                      !disabledMake
                        ? 'bg-[#4E9653] text-white hover:bg-[#3D7E42] active:scale-95'
                        : 'cursor-not-allowed bg-[#E5DEC9] text-[#8B7D6B]'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>
                      {slotsFull && canMake
                        ? 'Máy đầy (3/3)'
                        : `Xay +${recipe.yieldQty} Thức ăn`}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
