import React from 'react';
import { Coins, Scale, Trophy } from 'lucide-react';
import { Item3DIcon } from '../../components/Item3DIcon';
import { CaughtBugEntry, CaughtFishEntry } from '../../types/townSystem';

interface FishingCatchBannerProps {
  caught: CaughtFishEntry | CaughtBugEntry | null;
  kind?: 'fish' | 'bug';
  isNewRecord?: boolean;
  onConfirm: () => void;
}

export const FishingCatchBanner: React.FC<FishingCatchBannerProps> = ({
  caught,
  kind = 'fish',
  isNewRecord = false,
  onConfirm,
}) => {
  if (!caught) return null;

  const isRare = caught.rarity === 'rare';
  const itemId = 'fishId' in caught ? caught.fishId : caught.bugId;
  const isBug = kind === 'bug' || 'bugId' in caught;

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 sm:bottom-5">
      <section
        aria-label={isBug ? 'Sinh vật vừa bắt' : 'Cá vừa câu'}
        className={`flex w-[min(372px,100%)] items-center gap-2.5 rounded-2xl border-[2.5px] bg-[#FFFDF7] px-2.5 py-2 shadow-xl ${
          isBug ? 'border-[#52B788]' : 'border-[#69B7D1]'
        }`}
      >
        <div
          className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
            isBug
              ? 'border-[#B7E4C7] bg-[#ECFDF5]'
              : 'border-[#BFE6F2] bg-[#EAF7FC]'
          }`}
        >
          <Item3DIcon itemId={itemId} className="h-10 w-10" />
          <span
            className={`absolute -bottom-1 rounded-full px-1.5 py-0.2 text-[8.5px] font-extrabold text-white ${
              isRare
                ? 'bg-[#D97706]'
                : isBug
                  ? 'bg-[#2B7A57]'
                  : 'bg-[#2B82A6]'
            }`}
          >
            {isRare ? 'Hiếm' : 'Thường'}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-display text-sm font-extrabold leading-tight text-[#2D2620]">
              {caught.name}
            </h3>
            {isNewRecord && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-[#FDE68A] px-1.5 py-0.5 text-[9px] font-extrabold text-[#92400E]">
                <Trophy className="h-2.5 w-2.5 text-[#D97706]" />
                Kỷ lục
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#F3E9D8] px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-[#3B3128]">
              <Scale className="h-3 w-3 text-[#8B5E3B]" />
              {caught.weightKg.toFixed(2)} kg
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-[#92400E]">
              <Coins className="h-3 w-3 text-[#D97706]" />
              +{caught.xuValue} Xu
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onConfirm}
          className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition-transform active:scale-95 ${
            isBug
              ? 'bg-[#2B7A57] hover:bg-[#236648]'
              : 'bg-[#2B82A6] hover:bg-[#237192]'
          }`}
        >
          Cất
        </button>
      </section>
    </div>
  );
};
