import React, { useState } from 'react';
import {
  Clock,
  Coins,
  Egg,
  Milk,
  Sprout,
  Store,
  Wheat,
  X,
} from 'lucide-react';
import {
  CROP_CATALOG,
  CropDef,
  KITCHEN_RECIPES,
} from '../features/farming/farmingCatalog';
import { getItemDisplayName, TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

type FarmerTab = 'seeds' | 'livestock';

interface ValleyFarmerModalProps {
  open: boolean;
  onClose: () => void;
  townState: TownPlayerState;
  cowMilkReady: boolean;
  milkCooldownSec: number;
  eggCooldownSec: number;
  onBuySeedPack: (crop: CropDef) => void;
  onFeedCowCrop: (cropItemId: string) => void;
  onCollectMilk: () => void;
  onCollectEggs: () => void;
  onSellFarmGoods: (kind: 'crop' | 'dish', itemId: string) => void;
}

export const ValleyFarmerModal: React.FC<ValleyFarmerModalProps> = ({
  open,
  onClose,
  townState,
  cowMilkReady,
  milkCooldownSec,
  eggCooldownSec,
  onBuySeedPack,
  onFeedCowCrop,
  onCollectMilk,
  onCollectEggs,
  onSellFarmGoods,
}) => {
  const [tab, setTab] = useState<FarmerTab>('seeds');

  if (!open) return null;

  const feedableCrops = CROP_CATALOG.filter(
    (c) => (townState.inventory[c.harvestItemId] ?? 0) > 0,
  );
  const sellableCrops = CROP_CATALOG.filter(
    (c) => (townState.inventory[c.harvestItemId] ?? 0) >= 3,
  );
  const sellableDishes = KITCHEN_RECIPES.filter(
    (r) => (townState.dishInventory[r.id] ?? 0) > 0,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/35 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Quầy Nông Sản Bác Tom"
        className="flex max-h-[min(86dvh,570px)] w-[min(460px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#4E9653] bg-[#FFFDF7] shadow-2xl"
      >
        <header className="flex items-center justify-between gap-2 bg-[#4E9653] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
              <Store className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-sm font-extrabold leading-tight">
                Nông Trại Bác Tom
              </h2>
              <p className="text-[10.5px] font-semibold text-white/85">
                Hạt giống thung lũng & Chuồng trại
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-extrabold text-[#92400E]">
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
              {townState.xuMay} Xu
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng quầy bác Tom"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Sub-tabs */}
        <div className="border-b border-[#EAE0CF] bg-[#F5F8EC] px-3 py-2">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#E2EAD3] p-1">
            <button
              type="button"
              onClick={() => setTab('seeds')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                tab === 'seeds'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                  : 'text-[#556B4E] hover:text-[#2D2620]'
              }`}
            >
              <Sprout className="h-3.5 w-3.5 text-[#4E9653]" />
              <span>Hạt Giống (Bác Tom)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('livestock')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                tab === 'livestock'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-xs'
                  : 'text-[#556B4E] hover:text-[#2D2620]'
              }`}
            >
              <Milk className="h-3.5 w-3.5 text-[#2B82A6]" />
              <span>Chuồng Trại & Thu Mua</span>
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {tab === 'seeds' ? (
            <div className="space-y-2">
              <p className="rounded-xl bg-[#EEF6EA] px-3 py-2 text-[11px] font-semibold text-[#346137]">
                Mua gói <b>3 hạt giống chỉ 1 Xu Mây</b>! Tưới nước lên luống đất sẽ giúp cây mọc nhanh hơn.
              </p>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {CROP_CATALOG.map((crop) => {
                  const seedCount = townState.inventory[crop.seedId] ?? 0;
                  const canAfford = townState.xuMay >= 1;
                  return (
                    <div
                      key={crop.id}
                      className="flex items-center gap-2.5 rounded-2xl border-2 border-[#E4DAC7] bg-[#FAF4E8] p-2.5"
                    >
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#E2D4BD] bg-[#FFFDF7]">
                        <Item3DIcon itemId={crop.seedId} className="h-12 w-12" />
                        {seedCount > 0 && (
                          <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white">
                            x{seedCount}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-xs font-extrabold text-[#2D2620]">
                          {crop.seedName}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-[#6B5D50]">
                          <Clock className="h-3 w-3 text-[#4E9653]" />
                          <span>
                            {crop.growSeconds}s • +{crop.harvestQty}{' '}
                            {crop.harvestName}
                          </span>
                        </p>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuySeedPack(crop)}
                          className={`mt-1.5 flex w-full items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] font-extrabold shadow-xs ${
                            canAfford
                              ? 'bg-[#4E9653] text-white hover:bg-[#3F7F44] active:scale-95'
                              : 'cursor-not-allowed bg-[#E5DAC7] text-[#8B7D6B]'
                          }`}
                        >
                          <span>Mua x3 • 1 Xu</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Cow Pasture Card */}
              <div className="rounded-2xl border-2 border-[#C8DFEE] bg-[#F2F9FD] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs">
                      <Item3DIcon itemId="ing_milk" className="h-9 w-9" />
                    </span>
                    <div>
                      <h3 className="text-xs font-extrabold text-[#1E3A5F]">
                        Chuồng Bò Sữa (x{townState.inventory.ing_milk ?? 0} sữa)
                      </h3>
                      <p className="text-[10.5px] font-semibold text-[#4A6B8A]">
                        {cowMilkReady
                          ? 'Bò đã có sữa tươi sẵn sàng vắt!'
                          : `Đang tạo sữa: còn ${milkCooldownSec}s (hoặc cho ăn nông sản)`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!cowMilkReady}
                    onClick={onCollectMilk}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold shadow-xs ${
                      cowMilkReady
                        ? 'bg-[#2B82A6] text-white hover:bg-[#226B8A] active:scale-95'
                        : 'cursor-not-allowed bg-[#DAE6EE] text-[#7B92A4]'
                    }`}
                  >
                    Vắt sữa
                  </button>
                </div>

                {!cowMilkReady && feedableCrops.length > 0 && (
                  <div className="mt-2.5 border-t border-[#D6E7F2] pt-2">
                    <p className="mb-1.5 text-[10px] font-bold text-[#4A6B8A]">
                      Cho bò ăn 1 nông sản để lấy sữa ngay:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {feedableCrops.map((crop) => (
                        <button
                          key={crop.id}
                          type="button"
                          onClick={() => onFeedCowCrop(crop.harvestItemId)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#B5D7EB] bg-white px-2 py-1 text-[10.5px] font-bold text-[#1E3A5F] hover:bg-[#E7F4FC] active:scale-95"
                        >
                          <Wheat className="h-3 w-3 text-[#4E9653]" />
                          <span>{crop.harvestName}</span>
                          <span className="text-[#6B7280]">
                            ({townState.inventory[crop.harvestItemId] ?? 0})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Chicken Coop Card */}
              <div className="rounded-2xl border-2 border-[#EFE0B8] bg-[#FDF9EC] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs">
                      <Item3DIcon itemId="ing_egg" className="h-9 w-9" />
                    </span>
                    <div>
                      <h3 className="text-xs font-extrabold text-[#5C3D12]">
                        Chuồng Gà Đẻ Trứng ({townState.coopEggCount}/3 quả trong ổ)
                      </h3>
                      <p className="text-[10.5px] font-semibold text-[#8A6732]">
                        {townState.coopEggCount >= 3
                          ? 'Ổ rơm đã đầy 3 quả trứng ấm hổi!'
                          : `Quả tiếp theo sau ${eggCooldownSec}s • Đang có ${townState.inventory.ing_egg ?? 0} trứng`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={townState.coopEggCount <= 0}
                    onClick={onCollectEggs}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold shadow-xs ${
                      townState.coopEggCount > 0
                        ? 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-95'
                        : 'cursor-not-allowed bg-[#EAE0C8] text-[#9A8B70]'
                    }`}
                  >
                    <Egg className="h-3.5 w-3.5" />
                    <span>Nhặt ({townState.coopEggCount})</span>
                  </button>
                </div>
              </div>

              {/* Farm Wholesale Booth */}
              <div className="rounded-2xl border-2 border-[#E6DAC6] bg-[#FAF4E8] p-3">
                <div className="flex items-center gap-1.5">
                  <Coins className="h-4 w-4 text-[#D97706]" />
                  <h3 className="text-xs font-extrabold text-[#2D2620]">
                    Bác Tom Thu Mua Nông Sản & Món Ăn
                  </h3>
                </div>
                <p className="mt-0.5 text-[10.5px] font-medium text-[#6B5D50]">
                  Đổi 3 nông sản thô hoặc 1 món ăn 3D thành <b>1 Xu Mây</b>.
                </p>

                {sellableCrops.length === 0 && sellableDishes.length === 0 ? (
                  <p className="mt-2 rounded-xl bg-[#F3E9D8] px-2.5 py-2 text-center text-[11px] font-bold text-[#7A6350]">
                    Hãy thu hoạch thêm nông sản (từ 3 cái) hoặc nấu món ăn để bán nhé!
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sellableCrops.map((crop) => (
                      <button
                        key={crop.harvestItemId}
                        type="button"
                        onClick={() => onSellFarmGoods('crop', crop.harvestItemId)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#C6DFBF] bg-[#EEF8EB] px-2.5 py-1 text-[10.5px] font-extrabold text-[#2E6934] hover:bg-[#DFF1D9] active:scale-95"
                      >
                        <span>
                          Bán 3 {getItemDisplayName(crop.harvestItemId)}
                        </span>
                        <span className="rounded bg-[#D97706] px-1 text-[9.5px] text-white">
                          +1 Xu
                        </span>
                      </button>
                    ))}
                    {sellableDishes.map((dish) => (
                      <button
                        key={dish.id}
                        type="button"
                        onClick={() => onSellFarmGoods('dish', dish.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0C6B2] bg-[#FDF1EB] px-2.5 py-1 text-[10.5px] font-extrabold text-[#9A4223] hover:bg-[#F9E3D7] active:scale-95"
                      >
                        <span>Bán 1 {dish.name}</span>
                        <span className="rounded bg-[#D97706] px-1 text-[9.5px] text-white">
                          +1 Xu
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
