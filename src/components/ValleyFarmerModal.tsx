import React, { useState } from 'react';
import { Clock, Coins, Package, Sparkles, Sprout, Store, X } from 'lucide-react';
import {
  BUYABLE_SEED_CROPS,
  CropDef,
  VALLEY_SUPPLY_CATALOG,
  ValleySupplyDef,
  getCropById,
} from '../features/farming/farmingCatalog';
import { TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

type FarmerTab = 'seeds' | 'supplies' | 'mutate';

interface ValleyFarmerModalProps {
  open: boolean;
  onClose: () => void;
  townState: TownPlayerState;
  onBuySeedPack: (crop: CropDef) => void;
  onBuyValleySupply: (supply: ValleySupplyDef) => void;
  onSellMutatedCrop: (uid: string) => void;
  onSellAllMutatedCrops: () => void;
}

export const ValleyFarmerModal: React.FC<ValleyFarmerModalProps> = ({
  open,
  onClose,
  townState,
  onBuySeedPack,
  onBuyValleySupply,
  onSellMutatedCrop,
  onSellAllMutatedCrops,
}) => {
  const [tab, setTab] = useState<FarmerTab>('seeds');

  if (!open) return null;

  const woodCount = townState.inventory.mat_wood ?? 0;
  const stoneCount = townState.inventory.mat_stone ?? 0;
  const mutatedList = townState.mutatedCropBasket;
  const totalMutatedXu = mutatedList.reduce((sum, item) => sum + item.xuValue, 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/45 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Quầy Hạt Giống Bác Tom"
        className="flex max-h-[min(86dvh,590px)] w-[min(480px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#4E9653] bg-[#FFFDF7] shadow-2xl"
      >
        <header className="flex items-center justify-between gap-2 bg-[#4E9653] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
              <Store className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-sm font-extrabold leading-tight">
                Quầy Bác Tom
              </h2>
              <p className="text-[10.5px] font-semibold text-white/90">
                Gỗ {woodCount} · Đá {stoneCount} · {townState.xuMay} Xu Mây
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng quầy bác Tom"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* 3 Sub-tabs */}
        <div className="border-b border-[#EAE0CF] bg-[#F5F8EC] px-3 py-2">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#E2EAD3] p-1">
            <button
              type="button"
              onClick={() => setTab('seeds')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-extrabold transition-colors whitespace-nowrap sm:text-xs ${
                tab === 'seeds'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                  : 'text-[#556B4E] hover:text-[#2D2620]'
              }`}
            >
              <Sprout className="h-3.5 w-3.5 text-[#4E9653]" />
              <span>Hạt Giống</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('supplies')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-extrabold transition-colors whitespace-nowrap sm:text-xs ${
                tab === 'supplies'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                  : 'text-[#556B4E] hover:text-[#2D2620]'
              }`}
            >
              <Package className="h-3.5 w-3.5 text-[#B45309]" />
              <span>Vật Tư</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('mutate')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-extrabold transition-colors whitespace-nowrap sm:text-xs ${
                tab === 'mutate'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                  : 'text-[#556B4E] hover:text-[#2D2620]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
              <span>Đột Biến ({mutatedList.length})</span>
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {tab === 'seeds' ? (
            <div className="space-y-2">
              <p className="rounded-xl bg-[#EEF6EA] px-3 py-1.5 text-[10.5px] font-bold text-[#346137]">
                Lai hoa: trồng 2 hoa sát nhau + tưới (Đỏ+Trắng→Hồng · Đỏ+Vàng→Tím · Đỏ+Đỏ→Đen · Hồng Đỏ+Trắng→Hồng Xanh)
              </p>

              <div className="grid grid-cols-2 gap-2">
                {BUYABLE_SEED_CROPS.map((crop) => {
                  const seedCount = townState.inventory[crop.seedId] ?? 0;
                  const barter = crop.seedBarter;
                  const seedCostXu = crop.seedCostXu ?? 1;
                  const canAfford = barter
                    ? (townState.inventory[barter.itemId] ?? 0) >= barter.qty
                    : townState.xuMay >= seedCostXu;
                  const btnLabel = barter
                    ? `Đổi x3 · ${barter.qty} ${barter.itemId === 'mat_wood' ? 'Gỗ' : 'Đá'}`
                    : `Mua x3 · ${seedCostXu} Xu`;

                  return (
                    <div
                      key={crop.id}
                      className="flex flex-col justify-between gap-2 rounded-2xl border border-[#E4DAC7] bg-[#FAF4E8] p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2D4BD] bg-[#FFFDF7]">
                          <Item3DIcon itemId={crop.seedId} className="h-9 w-9" />
                          {seedCount > 0 && (
                            <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[9px] font-extrabold tabular-nums text-white">
                              x{seedCount}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-xs font-extrabold text-[#2D2620]">
                            {crop.seedName}
                          </h3>
                          <p className="mt-0.5 flex items-center gap-1 text-[10px] font-bold tabular-nums text-[#6B5D50]">
                            <Clock className="h-2.5 w-2.5 shrink-0 text-[#4E9653]" />
                            <span className="truncate">
                              {crop.growSeconds}s · +{crop.harvestQty}
                            </span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuySeedPack(crop)}
                        className={`w-full rounded-xl py-1.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                          canAfford
                            ? barter
                              ? 'bg-[#5A7D3E] text-white hover:bg-[#496731] active:scale-95'
                              : 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-95'
                            : 'cursor-not-allowed bg-[#E5DAC7] text-[#8B7D6B]'
                        }`}
                      >
                        {btnLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === 'supplies' ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {VALLEY_SUPPLY_CATALOG.map((sup) => {
                const owned = townState.inventory[sup.id] ?? 0;
                const canBuy = townState.xuMay >= sup.costXu;
                return (
                  <div
                    key={sup.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-[#CFE0C2] bg-[#FAF4E8] p-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2D4BD] bg-[#FFFDF7]">
                        <Item3DIcon itemId={sup.id} className="h-9 w-9" />
                        {owned > 0 && (
                          <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[9px] font-extrabold tabular-nums text-white">
                            x{owned}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-xs font-extrabold text-[#2D2620]">
                          {sup.name}
                        </h3>
                        <p className="text-[10px] font-bold text-[#6B5D50]">
                          {sup.effectLabel}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyValleySupply(sup)}
                      className={`w-full rounded-xl py-1.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                        canBuy
                          ? 'bg-[#4E9653] text-white hover:bg-[#3E7C43] active:scale-95'
                          : 'cursor-not-allowed bg-[#E5DAC7] text-[#8B7D6B]'
                      }`}
                    >
                      Mua x{sup.packQty} · {sup.costXu} Xu
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-[#FEF6E8] px-3 py-2 text-[10.5px] font-bold text-[#7C4B1C]">
                Bác Tom thu mua nông sản & hoa đột biến bằng Xu Mây: cây Khổng lồ càng nặng cân càng được giá cao!
              </div>

              {mutatedList.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD2BD] bg-[#FAF4E8] py-10 text-center">
                  <Sparkles className="mb-1.5 h-7 w-7 text-[#D97706]" />
                  <p className="text-xs font-bold text-[#7A6350]">
                    Chưa có cây đột biến trong Túi vườn
                  </p>
                  <p className="mt-0.5 text-[10.5px] font-medium text-[#9A8570]">
                    Bón phân hoặc chăm sóc luống để nảy ra giống Khổng lồ, Vàng hoặc Cầu vồng!
                  </p>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onSellAllMutatedCrops}
                    className="flex w-full items-center justify-between rounded-2xl border border-[#469B6C] bg-[#E8F6EE] px-3.5 py-2 text-xs font-extrabold text-[#1E5E42] active:scale-[0.99]"
                  >
                    <span>Bán tất cả ({mutatedList.length} cây đột biến)</span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#469B6C] px-2.5 py-1 text-[11px] text-white">
                      <Coins className="h-3.5 w-3.5" />
                      +{totalMutatedXu} Xu
                    </span>
                  </button>

                  <div className="space-y-1.5">
                    {[...mutatedList].reverse().map((entry) => {
                      const def = getCropById(entry.cropId);
                      const iconId = def?.harvestItemId ?? entry.cropId;
                      const variantLabel =
                        entry.variant === 'rainbow'
                          ? 'Cầu vồng'
                          : entry.variant === 'gold'
                            ? 'Vàng'
                            : 'Khổng lồ';
                      const badgeCls =
                        entry.variant === 'rainbow'
                          ? 'bg-[#A855F7]'
                          : entry.variant === 'gold'
                            ? 'bg-[#D97706]'
                            : 'bg-[#16A34A]';

                      return (
                        <div
                          key={entry.uid}
                          className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#E6D6BE] bg-[#FAF4E8] px-2.5 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2D4BD] bg-[#FFFDF7]">
                              <Item3DIcon itemId={iconId} className="h-9 w-9" />
                              <span
                                className={`absolute -bottom-1 -right-1 rounded px-1 py-0.5 text-[8.5px] font-extrabold text-white ${badgeCls}`}
                              >
                                {variantLabel}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-[#2D2620]">
                                {entry.name} ({variantLabel})
                              </p>
                              <p className="text-[10.5px] font-bold tabular-nums text-[#6B5D50]">
                                Cân nặng: {entry.weightKg.toFixed(2)} kg
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onSellMutatedCrop(entry.uid)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#D97706] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#B45309] active:scale-95"
                          >
                            <Coins className="h-3 w-3" />
                            <span>Bán +{entry.xuValue} Xu</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
