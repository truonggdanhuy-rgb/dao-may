import React from 'react';
import { Flame, Soup, Sparkles, Utensils, X } from 'lucide-react';
import { getMushroomDef } from './mushroomCatalog';
import { MUSHROOM_SOUP_CATALOG } from './mushroomSoupCatalog';
import { Item3DIcon } from '../../components/Item3DIcon';

interface SoupPotModalProps {
  open: boolean;
  onClose: () => void;
  inventory: Record<string, number>;
  dishInventory: Record<string, number>;
  soupCooldownLeftSec: number;
  energy: number;
  happiness: number;
  onDrinkCampfireSoup: () => void;
  onCookMushroomSoup: (soupId: string) => void;
  onEatMushroomSoup: (soupId: string) => void;
}

export const SoupPotModal: React.FC<SoupPotModalProps> = ({
  open,
  onClose,
  inventory,
  dishInventory,
  soupCooldownLeftSec,
  energy,
  happiness,
  onDrinkCampfireSoup,
  onCookMushroomSoup,
  onEatMushroomSoup,
}) => {
  if (!open) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#231B14]/45 p-3">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-[3px] border-[#9A5B2F] bg-[#FFF9EF] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EEDCC2] bg-[#F5E4C8] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#D97706] text-white shadow-sm">
              <Soup className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-[#3B2A1E]">
                Nồi Súp Nấm Lửa Trại
              </h2>
              <p className="text-[11px] font-semibold text-[#7C5B3E]">
                Nấu nấm hái trên đảo thành súp thơm — người ăn hồi sức hoặc đút bé Trứng/Rồng Poke!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFC9AA] bg-white text-[#5C4634] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free Campfire Quick Simmer Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F2E3CC] bg-[#FFF4E0] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6E4928]">
            <Flame className="h-4 w-4 text-[#EA580C]" />
            <span>
              Súp lửa trại miễn phí (+15 Thể lực, +5 Vui vẻ) • Thể lực {Math.round(energy)}% • Vui vẻ {Math.round(happiness)}%
            </span>
          </div>
          <button
            type="button"
            disabled={soupCooldownLeftSec > 0}
            onClick={onDrinkCampfireSoup}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
              soupCooldownLeftSec > 0
                ? 'cursor-not-allowed bg-[#E5D7C3] text-[#8E7761]'
                : 'bg-[#EA580C] text-white shadow-sm active:scale-95'
            }`}
          >
            {soupCooldownLeftSec > 0
              ? `Đang ninh (${soupCooldownLeftSec}s)`
              : 'Húp ngay miễn phí'}
          </button>
        </div>

        {/* 7 Mushroom Soup Recipes */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {MUSHROOM_SOUP_CATALOG.map((soup) => {
              const mush = getMushroomDef(soup.mushroomId);
              const haveMush = inventory[soup.mushroomId] ?? 0;
              const stockSoup = dishInventory[soup.id] ?? 0;
              const canCook = haveMush >= soup.mushroomQty;

              return (
                <div
                  key={soup.id}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#EAD8BF] bg-white p-3 shadow-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#F2E4CE] bg-[#FFF7EC]">
                      <Item3DIcon itemId={soup.id} className="h-12 w-12" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="truncate text-xs font-extrabold text-[#2D2219]">
                          {soup.name}
                        </h3>
                        {stockSoup > 0 && (
                          <span className="shrink-0 rounded-md bg-[#E6F6EC] px-1.5 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                            Túi: x{stockSoup}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10px] font-medium text-[#7A6653]">
                        {soup.desc}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 ${
                            canCook
                              ? 'bg-[#DCFCE7] text-[#166534]'
                              : 'bg-[#FEE2E2] text-[#991B1B]'
                          }`}
                        >
                          {mush.name}: {haveMush}/{soup.mushroomQty}
                        </span>
                        <span className="rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[#92400E]">
                          +{soup.energyGain} TL / +{soup.petHappinessGain}% Pet
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canCook}
                      onClick={() => onCookMushroomSoup(soup.id)}
                      className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-extrabold transition ${
                        canCook
                          ? 'bg-[#D97706] text-white shadow-sm active:scale-95'
                          : 'cursor-not-allowed bg-[#EDE5D9] text-[#9E8B78]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Nấu Súp
                    </button>
                    {stockSoup > 0 && (
                      <button
                        type="button"
                        onClick={() => onEatMushroomSoup(soup.id)}
                        className="flex items-center justify-center gap-1 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-extrabold text-[#334155] active:scale-95"
                      >
                        <Utensils className="h-3.5 w-3.5" />
                        Ăn
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
