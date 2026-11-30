import React, { useState } from 'react';
import {
  Clock,
  Egg,
  HeartPulse,
  Milk,
  Package,
  Scissors,
  Sparkles,
  Sprout,
  Store,
  Utensils,
  Wheat,
  X,
} from 'lucide-react';
import {
  AnimalGroupKey,
  BUYABLE_SEED_CROPS,
  CropDef,
  VALLEY_SUPPLY_CATALOG,
  ValleySupplyDef,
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
  sheepWoolReady: boolean;
  woolCooldownSec: number;
  hiveHoneyReady: boolean;
  honeyCooldownSec: number;
  onBuySeedPack: (crop: CropDef) => void;
  onBuyValleySupply: (supply: ValleySupplyDef) => void;
  onCraftFeedFromCrop: (cropItemId: string) => void;
  onFeedAnimalGroup: (group: AnimalGroupKey, feedItemId?: string) => void;
  onCureAnimalGroup: (group: AnimalGroupKey) => void;
  onCollectMilk: () => void;
  onCollectEggs: () => void;
  onShearSheep: () => void;
  onCollectHoney: () => void;
}

const FEED_CRAFT_CROPS = [
  { itemId: 'ing_flour', label: 'Bột Mì' },
  { itemId: 'ing_carrot', label: 'Cà Rốt' },
  { itemId: 'ing_corn', label: 'Bắp Ngọt' },
];

export const ValleyFarmerModal: React.FC<ValleyFarmerModalProps> = ({
  open,
  onClose,
  townState,
  cowMilkReady,
  milkCooldownSec,
  eggCooldownSec,
  sheepWoolReady,
  woolCooldownSec,
  hiveHoneyReady,
  honeyCooldownSec,
  onBuySeedPack,
  onBuyValleySupply,
  onCraftFeedFromCrop,
  onFeedAnimalGroup,
  onCureAnimalGroup,
  onCollectMilk,
  onCollectEggs,
  onShearSheep,
  onCollectHoney,
}) => {
  const [tab, setTab] = useState<FarmerTab>('seeds');

  if (!open) return null;

  const woodCount = townState.inventory.mat_wood ?? 0;
  const stoneCount = townState.inventory.mat_stone ?? 0;
  const fertCount = townState.inventory.item_fertilizer ?? 0;
  const feedCount = townState.inventory.item_animal_feed ?? 0;
  const medCount = townState.inventory.item_animal_med ?? 0;

  const cowCare = townState.animalCare?.cow ?? { fed: true, sick: false };
  const coopCare = townState.animalCare?.coop ?? { fed: true, sick: false };
  const sheepCare = townState.animalCare?.sheep ?? { fed: true, sick: false };

  const renderCareBadge = (care: { fed: boolean; sick: boolean }) => {
    if (care.sick) {
      return (
        <span className="rounded-md bg-[#FEE2E2] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#B91C1C]">
          Bị ốm • Ngưng ra SP
        </span>
      );
    }
    if (!care.fed) {
      return (
        <span className="rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#B45309]">
          Đói • Chậm x2.5
        </span>
      );
    }
    return (
      <span className="rounded-md bg-[#DCFCE7] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#15803D]">
        Khỏe & No
      </span>
    );
  };

  const renderCareActions = (
    group: AnimalGroupKey,
    care: { fed: boolean; sick: boolean },
  ) => {
    if (!care.sick && care.fed) return null;
    return (
      <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-black/10 pt-2">
        {care.sick && (
          <button
            type="button"
            disabled={medCount <= 0}
            onClick={() => onCureAnimalGroup(group)}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[10.5px] font-extrabold shadow-xs ${
              medCount > 0
                ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C] active:scale-95'
                : 'cursor-not-allowed bg-[#F3E2E2] text-[#9E7777]'
            }`}
          >
            <HeartPulse className="h-3 w-3" />
            <span>Chữa bệnh (1 Thuốc • có {medCount})</span>
          </button>
        )}
        {!care.fed && (
          <button
            type="button"
            disabled={feedCount <= 0}
            onClick={() => onFeedAnimalGroup(group, 'item_animal_feed')}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[10.5px] font-extrabold shadow-xs ${
              feedCount > 0
                ? 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-95'
                : 'cursor-not-allowed bg-[#EDE4D3] text-[#9A8B70]'
            }`}
          >
            <Utensils className="h-3 w-3" />
            <span>Cho ăn (1 Thức ăn • có {feedCount})</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/35 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Nông Trại Bác Tom"
        className="flex max-h-[min(86dvh,600px)] w-[min(480px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#4E9653] bg-[#FFFDF7] shadow-2xl"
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
              <p className="text-[10.5px] font-semibold text-white/90">
                Hạt giống • Vật tư • Chuồng thú
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums">
              Gỗ {woodCount} • Đá {stoneCount}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-[#92400E]">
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
              <span>Hạt Giống (Gỗ / Đá / Xu)</span>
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
              <span>Vật Tư & Chăn Nuôi</span>
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {tab === 'seeds' ? (
            <div className="space-y-2">
              <div className="rounded-xl bg-[#EEF6EA] px-3 py-1.5 text-[10.5px] font-bold text-[#346137]">
                Lai hoa: trồng 2 hoa sát nhau + tưới nước (Đỏ+Trắng→Hồng • Đỏ+Vàng→Tím • Đỏ+Đỏ→Đen • Hồng Đỏ+Trắng→Hồng Xanh)
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {BUYABLE_SEED_CROPS.map((crop) => {
                  const seedCount = townState.inventory[crop.seedId] ?? 0;
                  const barter = crop.seedBarter;
                  const seedCostXu = crop.seedCostXu ?? 1;
                  const canAfford = barter
                    ? (townState.inventory[barter.itemId] ?? 0) >= barter.qty
                    : townState.xuMay >= seedCostXu;
                  const btnLabel = barter
                    ? `Đổi x3 • ${barter.qty} ${barter.itemId === 'mat_wood' ? 'Gỗ' : 'Đá'}`
                    : `Mua x3 • ${seedCostXu} Xu`;

                  return (
                    <div
                      key={crop.id}
                      className="flex items-center gap-2.5 rounded-2xl border-2 border-[#E4DAC7] bg-[#FAF4E8] p-2.5"
                    >
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#E2D4BD] bg-[#FFFDF7]">
                        <Item3DIcon itemId={crop.seedId} className="h-12 w-12" />
                        {seedCount > 0 && (
                          <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[9.5px] font-extrabold tabular-nums text-white">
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
                            {crop.growSeconds}s • +{crop.harvestQty} {crop.harvestName}
                          </span>
                        </p>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuySeedPack(crop)}
                          className={`mt-1.5 flex w-full items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] font-extrabold shadow-xs ${
                            canAfford
                              ? barter
                                ? 'bg-[#5A7D3E] text-white hover:bg-[#496731] active:scale-95'
                                : 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-95'
                              : 'cursor-not-allowed bg-[#E5DAC7] text-[#8B7D6B]'
                          }`}
                        >
                          <span>{btnLabel}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Valley Supplies (1 Xu Mây sinks) */}
              <div className="rounded-2xl border-2 border-[#D7E6CA] bg-[#F4F9EE] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-[#2B4E24]">
                    Vật Tư Nông Trại (1 Xu Mây)
                  </h3>
                  <span className="text-[10px] font-bold text-[#55704A]">
                    Bón: {fertCount} • Ăn: {feedCount} • Thuốc: {medCount}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {VALLEY_SUPPLY_CATALOG.map((sup) => {
                    const owned = townState.inventory[sup.id] ?? 0;
                    const canBuy = townState.xuMay >= sup.costXu;
                    return (
                      <div
                        key={sup.id}
                        className="flex flex-col justify-between rounded-xl border border-[#CFE0C2] bg-[#FFFDF7] p-2"
                      >
                        <div className="flex items-center gap-1.5">
                          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F5F8F0]">
                            <Item3DIcon itemId={sup.id} className="h-8 w-8" />
                            {owned > 0 && (
                              <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[8.5px] font-extrabold text-white">
                                x{owned}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[10.5px] font-extrabold text-[#2D2620]">
                              {sup.name}
                            </p>
                            <p className="line-clamp-1 text-[9px] font-semibold text-[#64748B]">
                              {sup.effectLabel}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyValleySupply(sup)}
                          className={`mt-1.5 w-full rounded-lg py-1 text-[10px] font-extrabold ${
                            canBuy
                              ? 'bg-[#4E9653] text-white hover:bg-[#3E7C43] active:scale-95'
                              : 'cursor-not-allowed bg-[#E5DAC7] text-[#8B7D6B]'
                          }`}
                        >
                          Mua x{sup.packQty} • {sup.costXu} Xu
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Free crop -> animal feed crafting */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[#DCE9D1] pt-2">
                  <span className="text-[10px] font-bold text-[#4A6842]">
                    Đổi thức ăn (2 nông sản → +2):
                  </span>
                  {FEED_CRAFT_CROPS.map((fc) => {
                    const have = townState.inventory[fc.itemId] ?? 0;
                    const ok = have >= 2;
                    return (
                      <button
                        key={fc.itemId}
                        type="button"
                        disabled={!ok}
                        onClick={() => onCraftFeedFromCrop(fc.itemId)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                          ok
                            ? 'border-[#B6D9A5] bg-white text-[#2E5E24] hover:bg-[#ECF7E6] active:scale-95'
                            : 'cursor-not-allowed border-[#E5E7EB] bg-[#F3F4F6] text-[#9CA3AF]'
                        }`}
                      >
                        <Wheat className="h-3 w-3" />
                        <span>
                          2 {fc.label} ({have})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cow Pasture Card */}
              <div className="rounded-2xl border-2 border-[#C8DFEE] bg-[#F2F9FD] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs">
                      <Item3DIcon itemId="ing_milk" className="h-9 w-9" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-xs font-extrabold text-[#1E3A5F]">
                          Bò Sữa (x{townState.inventory.ing_milk ?? 0})
                        </h3>
                        {renderCareBadge(cowCare)}
                      </div>
                      <p className="text-[10.5px] font-semibold tabular-nums text-[#4A6B8A]">
                        {cowCare.sick
                          ? 'Cần thuốc thú y để hồi phục'
                          : cowMilkReady
                            ? 'Sẵn sàng vắt sữa'
                            : `Còn ${milkCooldownSec}s`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!cowMilkReady || cowCare.sick}
                    onClick={onCollectMilk}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold shadow-xs ${
                      cowMilkReady && !cowCare.sick
                        ? 'bg-[#2B82A6] text-white hover:bg-[#226B8A] active:scale-95'
                        : 'cursor-not-allowed bg-[#DAE6EE] text-[#7B92A4]'
                    }`}
                  >
                    Vắt sữa
                  </button>
                </div>
                {renderCareActions('cow', cowCare)}
              </div>

              {/* Chicken Coop Card */}
              <div className="rounded-2xl border-2 border-[#EFE0B8] bg-[#FDF9EC] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs">
                      <Item3DIcon itemId="ing_egg" className="h-9 w-9" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-xs font-extrabold text-[#5C3D12]">
                          Gà Đẻ Trứng ({townState.coopEggCount}/3)
                        </h3>
                        {renderCareBadge(coopCare)}
                      </div>
                      <p className="text-[10.5px] font-semibold tabular-nums text-[#8A6732]">
                        {coopCare.sick
                          ? 'Cần thuốc thú y để gà đẻ tiếp'
                          : townState.coopEggCount >= 3
                            ? 'Đầy ổ trứng'
                            : `Quả tiếp: ${eggCooldownSec}s • Túi: x${townState.inventory.ing_egg ?? 0}`}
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
                {renderCareActions('coop', coopCare)}
              </div>

              {/* Fluffy Sheep Card */}
              <div className="rounded-2xl border-2 border-[#E7DCCE] bg-[#FAF7F2] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs">
                      <Item3DIcon itemId="ing_wool" className="h-9 w-9" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-xs font-extrabold text-[#3D3229]">
                          Cừu Bông (x{townState.inventory.ing_wool ?? 0} lông)
                        </h3>
                        {renderCareBadge(sheepCare)}
                      </div>
                      <p className="text-[10.5px] font-semibold tabular-nums text-[#746253]">
                        {sheepCare.sick
                          ? 'Cần thuốc thú y để mọc lông lại'
                          : sheepWoolReady
                            ? 'Lông dày sẵn sàng cắt'
                            : `Mọc lại: ${woolCooldownSec}s`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!sheepWoolReady || sheepCare.sick}
                    onClick={onShearSheep}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold shadow-xs ${
                      sheepWoolReady && !sheepCare.sick
                        ? 'bg-[#7C5B3E] text-white hover:bg-[#664A32] active:scale-95'
                        : 'cursor-not-allowed bg-[#E6DFD6] text-[#9B8F83]'
                    }`}
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    <span>Cắt lông</span>
                  </button>
                </div>
                {renderCareActions('sheep', sheepCare)}
              </div>

              {/* Beehive Tree Card */}
              <div className="rounded-2xl border-2 border-[#F5DDA8] bg-[#FFF8E6] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs">
                      <Item3DIcon itemId="ing_honey" className="h-9 w-9" />
                    </span>
                    <div>
                      <h3 className="text-xs font-extrabold text-[#78350F]">
                        Tổ Ong Rừng (x{townState.inventory.ing_honey ?? 0} mật)
                      </h3>
                      <p className="text-[10.5px] font-semibold tabular-nums text-[#92400E]">
                        {hiveHoneyReady ? 'Mật đầy tổ' : `Chờ mật: ${honeyCooldownSec}s`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!hiveHoneyReady}
                    onClick={onCollectHoney}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold shadow-xs ${
                      hiveHoneyReady
                        ? 'bg-[#E59312] text-white hover:bg-[#C67A08] active:scale-95'
                        : 'cursor-not-allowed bg-[#EFE2C2] text-[#9E8B63]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Thu mật</span>
                  </button>
                </div>
              </div>

              {/* Farm Bundles / Orders Coming Soon (replaces raw retail Xu selling) */}
              <div className="rounded-2xl border-2 border-dashed border-[#D6C5AA] bg-[#FAF4E8] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EFE2CC] text-[#8B5E2E]">
                      <Package className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-xs font-extrabold text-[#2D2620]">
                        Giao Bó & Đơn Hàng Nông Sản
                      </h3>
                      <p className="text-[10.5px] font-semibold text-[#6B5D50]">
                        Tích trữ nông sản, hoa & thành phẩm để giao theo đơn nhận Xu Mây.
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#E8D7BC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#6E4A22]">
                    Coming Soon
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

// Re-export getItemDisplayName safeguard if needed externally
void getItemDisplayName;
