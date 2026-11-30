import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Cog,
  Flame,
  Hand,
  Heart,
  Sparkles,
  UtensilsCrossed,
  Wheat,
  X,
  Zap,
} from 'lucide-react';
import {
  ARTISAN_RECIPES,
  ArtisanRecipeDef,
  FLOWER_ITEM_IDS,
  KITCHEN_RECIPES,
  KitchenRecipeDef,
  MAX_ARTISAN_SLOTS,
  MAX_SIMULTANEOUS_COOK_SLOTS,
  getArtisanRecipe,
  getKitchenRecipe,
} from '../features/farming/farmingCatalog';
import { getItemDisplayName, TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

export type KitchenHubTab = 'cook' | 'artisan' | 'feed';

interface ValleyKitchenModalProps {
  open: boolean;
  initialTab?: KitchenHubTab;
  onClose: () => void;
  townState: TownPlayerState;
  valleyTimeNow: number;
  onStartCookSlot: (recipe: KitchenRecipeDef) => void;
  onCollectCookSlot: (slotIndex: number) => void;
  onHoldDish: (dishId: string) => void;
  onEatDish: (dishId: string) => void;
  onStartArtisanSlot: (recipe: ArtisanRecipeDef) => void;
  onCollectArtisanSlot: (slotIndex: number) => void;
  onEatArtisan: (artId: string) => void;
  onCraftFeedFromCrop: (cropItemId: string) => void;
}

const FEED_CRAFT_CROPS = [
  { itemId: 'ing_flour', label: 'Bột Mì' },
  { itemId: 'ing_carrot', label: 'Cà Rốt' },
  { itemId: 'ing_corn', label: 'Bắp Ngọt' },
  { itemId: 'ing_tomato', label: 'Cà Chua' },
];

export const ValleyKitchenModal: React.FC<ValleyKitchenModalProps> = ({
  open,
  initialTab = 'cook',
  onClose,
  townState,
  valleyTimeNow,
  onStartCookSlot,
  onCollectCookSlot,
  onHoldDish,
  onEatDish,
  onStartArtisanSlot,
  onCollectArtisanSlot,
  onEatArtisan,
  onCraftFeedFromCrop,
}) => {
  const [tab, setTab] = useState<KitchenHubTab>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const cookFull = townState.kitchenSlots.length >= MAX_SIMULTANEOUS_COOK_SLOTS;
  const artisanFull = townState.artisanSlots.length >= MAX_ARTISAN_SLOTS;
  const totalFlowers = FLOWER_ITEM_IDS.reduce(
    (sum, id) => sum + (townState.inventory[id] ?? 0),
    0,
  );
  const feedOwned = townState.inventory.item_animal_feed ?? 0;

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
                Bếp {townState.kitchenSlots.length}/{MAX_SIMULTANEOUS_COOK_SLOTS} · Máy {townState.artisanSlots.length}/{MAX_ARTISAN_SLOTS}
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

        {/* 3 Compact Hub Tabs */}
        <div className="border-b border-[#EFE3D0] bg-[#FAF1E4] px-3 py-2">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#EAD8C3] p-1">
            <button
              type="button"
              onClick={() => setTab('cook')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
                tab === 'cook'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                  : 'text-[#6B4A35] hover:text-[#2D2620]'
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-[#C25E3A]" />
              <span>Nấu ăn</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('artisan')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
                tab === 'artisan'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                  : 'text-[#6B4A35] hover:text-[#2D2620]'
              }`}
            >
              <Cog className="h-3.5 w-3.5 text-[#9353B8]" />
              <span>Chế biến</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('feed')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
                tab === 'feed'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                  : 'text-[#6B4A35] hover:text-[#2D2620]'
              }`}
            >
              <Wheat className="h-3.5 w-3.5 text-[#4E9653]" />
              <span>Thức ăn</span>
            </button>
          </div>
        </div>

        {/* Active Slots Strip for Cook / Artisan */}
        {tab !== 'feed' && (
          <div className="border-b border-[#EFE3D0] bg-[#F7F1E8] px-3 py-2">
            <div className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((idx) => {
                const slot =
                  tab === 'cook'
                    ? townState.kitchenSlots[idx]
                    : townState.artisanSlots[idx];
                if (!slot) {
                  return (
                    <div
                      key={idx}
                      className="flex h-[54px] flex-col items-center justify-center rounded-xl border border-dashed border-[#D8C4AA] bg-[#FFFDF7]/70 text-[10px] font-bold text-[#9A8570]"
                    >
                      <span>{tab === 'cook' ? `Bếp #${idx + 1}` : `Máy #${idx + 1}`} trống</span>
                    </div>
                  );
                }
                const def =
                  tab === 'cook'
                    ? getKitchenRecipe(slot.recipeId)
                    : getArtisanRecipe(slot.recipeId);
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
                        onClick={() =>
                          tab === 'cook'
                            ? onCollectCookSlot(idx)
                            : onCollectArtisanSlot(idx)
                        }
                        className="flex w-full items-center justify-center gap-0.5 rounded-lg bg-[#469B6C] py-0.5 text-[9.5px] font-extrabold text-white active:scale-95"
                      >
                        <Check className="h-2.5 w-2.5" />
                        <span>Thu</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EDE0CC]">
                          <div
                            className={`h-full rounded-full transition-all ${
                              tab === 'cook' ? 'bg-[#EA580C]' : 'bg-[#9353B8]'
                            }`}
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
        )}

        {/* Recipe Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {tab === 'cook' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {KITCHEN_RECIPES.map((recipe) => {
                const canCook = recipe.ingredients.every(
                  (ing) => (townState.inventory[ing.itemId] ?? 0) >= ing.qty,
                );
                const dishCount = townState.dishInventory[recipe.id] ?? 0;
                const disabledCook = !canCook || cookFull;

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
                        <h3 className="truncate text-xs font-extrabold text-[#2D2620]">
                          {recipe.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[9.5px] font-bold tabular-nums text-[#6B5D50]">
                          <span className="inline-flex items-center gap-0.5">
                            <Clock className="h-2.5 w-2.5" />
                            {recipe.cookSeconds}s
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#2B7A57]">
                            <Zap className="h-2.5 w-2.5" />+{recipe.energyGain}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#BE185D]">
                            <Heart className="h-2.5 w-2.5" />+{recipe.happinessGain}
                          </span>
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
          )}

          {tab === 'artisan' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ARTISAN_RECIPES.map((recipe) => {
                const canMake = recipe.ingredients.every((ing) =>
                  ing.anyFlower
                    ? totalFlowers >= ing.qty
                    : (townState.inventory[ing.itemId] ?? 0) >= ing.qty,
                );
                const ownedCount = townState.inventory[recipe.id] ?? 0;
                const disabledMake = !canMake || artisanFull;

                return (
                  <div
                    key={recipe.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-[#E6D9F0] bg-[#FAF6FE] p-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DECBE8] bg-[#FFFDF7]">
                        <Item3DIcon itemId={recipe.id} className="h-9 w-9" />
                        {ownedCount > 0 && (
                          <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[9px] font-extrabold tabular-nums text-white">
                            x{ownedCount}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-xs font-extrabold text-[#2D2620]">
                          {recipe.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[9.5px] font-bold tabular-nums text-[#6B5D50]">
                          <span className="inline-flex items-center gap-0.5 text-[#7B4B9E]">
                            {recipe.machineLabel}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 text-[#2B7A57]">
                            <Zap className="h-2.5 w-2.5" />+{recipe.energyGain}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {recipe.ingredients.map((ing) => {
                        const have = ing.anyFlower
                          ? totalFlowers
                          : (townState.inventory[ing.itemId] ?? 0);
                        const ok = have >= ing.qty;
                        const label = ing.anyFlower
                          ? 'Hoa'
                          : getItemDisplayName(ing.itemId);
                        return (
                          <span
                            key={ing.itemId}
                            className={`rounded-md border px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums ${
                              ok
                                ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#236544]'
                                : 'border-[#F2C6C6] bg-[#FDF2F2] text-[#A43232]'
                            }`}
                          >
                            {label} {have}/{ing.qty}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={disabledMake}
                        onClick={() => onStartArtisanSlot(recipe)}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                          !disabledMake
                            ? 'bg-[#9353B8] text-white hover:bg-[#7A3F9E] active:scale-95'
                            : 'cursor-not-allowed bg-[#E5DCEB] text-[#8E7D9A]'
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>
                          {artisanFull && canMake
                            ? 'Đầy máy'
                            : `Chế (${recipe.processSeconds}s)`}
                        </span>
                      </button>

                      {ownedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => onEatArtisan(recipe.id)}
                          className="rounded-xl border border-[#E6B88A] bg-[#FEF3C7] px-2.5 py-1 text-[10.5px] font-extrabold text-[#92400E] active:scale-95"
                        >
                          Ăn
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'feed' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-2xl border border-[#DCE9D1] bg-[#F4F9EE] px-3 py-2">
                <div className="flex items-center gap-2">
                  <Item3DIcon itemId="item_animal_feed" className="h-8 w-8" />
                  <div>
                    <h3 className="text-xs font-extrabold text-[#2B4E24]">
                      Thức Ăn Chăn Nuôi
                    </h3>
                    <p className="text-[10px] font-bold text-[#55704A]">
                      2 nông sản → +2 thức ăn cho Bò, Gà, Cừu
                    </p>
                  </div>
                </div>
                <span className="text-xs font-extrabold tabular-nums text-[#2B4E24]">
                  Có x{feedOwned}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {FEED_CRAFT_CROPS.map((fc) => {
                  const have = townState.inventory[fc.itemId] ?? 0;
                  const ok = have >= 2;
                  return (
                    <div
                      key={fc.itemId}
                      className="flex flex-col justify-between gap-2 rounded-2xl border border-[#E4DAC7] bg-[#FAF4E8] p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2D4BD] bg-[#FFFDF7]">
                          <Item3DIcon itemId={fc.itemId} className="h-8 w-8" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-xs font-extrabold text-[#2D2620]">
                            {fc.label}
                          </h3>
                          <p className="text-[10px] font-bold tabular-nums text-[#6B5D50]">
                            Túi: {have} / cần 2
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!ok}
                        onClick={() => onCraftFeedFromCrop(fc.itemId)}
                        className={`w-full rounded-xl py-1.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                          ok
                            ? 'bg-[#4E9653] text-white hover:bg-[#3E7C43] active:scale-95'
                            : 'cursor-not-allowed bg-[#E5DAC7] text-[#8B7D6B]'
                        }`}
                      >
                        Chế +2 Thức ăn
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
