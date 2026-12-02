import React from 'react';
import {
  Egg,
  Flower2,
  HeartPulse,
  Milk,
  Scissors,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  AnimalGroupKey,
  COOP_MAX_EGGS,
  HIVE_FORAGE_SECONDS,
  HIVE_MAX_HONEY,
  HIVE_NECTAR_PER_JAR,
  VALLEY_SUPPLY_CATALOG,
} from '../features/farming/farmingCatalog';
import { TownPlayerState } from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

export type ValleyAnimalKind = 'cow' | 'coop' | 'sheep' | 'hive';

interface ValleyAnimalModalProps {
  animalKind: ValleyAnimalKind | null;
  onClose: () => void;
  townState: TownPlayerState;
  cowMilkReady: boolean;
  milkCooldownSec: number;
  eggCooldownSec: number;
  sheepWoolReady: boolean;
  woolCooldownSec: number;
  hiveHoneyReady: boolean;
  honeyCooldownSec: number;
  onCollectMilk: () => void;
  onCollectEggs: () => void;
  onShearSheep: () => void;
  onCollectHoney: () => void;
  onFeedAnimalGroup: (group: AnimalGroupKey, feedItemId?: string) => void;
  onCureAnimalGroup: (group: AnimalGroupKey) => void;
  onStartPlaceBush?: () => void;
  onBuyNectarBush?: () => void;
}

export const ValleyAnimalModal: React.FC<ValleyAnimalModalProps> = ({
  animalKind,
  onClose,
  townState,
  cowMilkReady,
  milkCooldownSec,
  eggCooldownSec,
  sheepWoolReady,
  woolCooldownSec,
  onCollectMilk,
  onCollectEggs,
  onShearSheep,
  onCollectHoney,
  onFeedAnimalGroup,
  onCureAnimalGroup,
  onStartPlaceBush,
  onBuyNectarBush,
}) => {
  if (!animalKind) return null;

  const feedCount = townState.inventory.item_animal_feed ?? 0;
  const medCount = townState.inventory.item_animal_med ?? 0;
  const bushInBag = townState.inventory.item_nectar_bush ?? 0;
  const nectarCost =
    VALLEY_SUPPLY_CATALOG.find((s) => s.id === 'item_nectar_bush')?.costXu ?? 18;

  const activeBushes = townState.nectarBushes.filter((b) => b.nectarLeft > 0);
  const totalNectarDrops = activeBushes.reduce((s, b) => s + b.nectarLeft, 0);
  const hiveStoredHoney = townState.hiveStoredHoney;
  const hiveNectarBuffer = townState.hiveNectarBuffer;
  const nextDropRemSec = Math.max(
    1,
    Math.ceil(HIVE_FORAGE_SECONDS - townState.hiveCycleElapsedSec),
  );

  const care =
    animalKind === 'hive'
      ? null
      : townState.animalCare?.[animalKind] ?? { fed: true, sick: false };

  const cfg = {
    cow: {
      title: 'Bò Sữa',
      border: '#2B82A6',
      headerBg: '#2B82A6',
      itemId: 'ing_milk',
      bagQty: townState.inventory.ing_milk ?? 0,
      ready: cowMilkReady && !care?.sick,
      readyLabel: 'Vắt sữa',
      waitText: care?.sick
        ? 'Bị ốm · Ngưng tạo sữa'
        : cowMilkReady
          ? 'Sẵn sàng vắt sữa'
          : `Chờ sữa: ${milkCooldownSec}s`,
      onCollect: onCollectMilk,
      icon: Milk,
    },
    coop: {
      title: 'Chuồng Gà',
      border: '#D97706',
      headerBg: '#D97706',
      itemId: 'ing_egg',
      bagQty: townState.inventory.ing_egg ?? 0,
      ready: townState.coopEggCount > 0,
      readyLabel: `Nhặt trứng (${townState.coopEggCount})`,
      waitText: care?.sick
        ? `Bị ốm · Ổ ${townState.coopEggCount}/${COOP_MAX_EGGS}`
        : townState.coopEggCount >= COOP_MAX_EGGS
          ? `Đầy ổ (${townState.coopEggCount}/${COOP_MAX_EGGS})`
          : `Ổ ${townState.coopEggCount}/${COOP_MAX_EGGS} · Quả tiếp: ${eggCooldownSec}s`,
      onCollect: onCollectEggs,
      icon: Egg,
    },
    sheep: {
      title: 'Cừu Bông',
      border: '#7C5B3E',
      headerBg: '#7C5B3E',
      itemId: 'ing_wool',
      bagQty: townState.inventory.ing_wool ?? 0,
      ready: sheepWoolReady && !care?.sick,
      readyLabel: 'Cắt lông',
      waitText: care?.sick
        ? 'Bị ốm · Ngưng mọc lông'
        : sheepWoolReady
          ? 'Lông dày sẵn sàng cắt'
          : `Mọc lông: ${woolCooldownSec}s`,
      onCollect: onShearSheep,
      icon: Scissors,
    },
    hive: {
      title: 'Cây Tổ Ong',
      border: '#E59312',
      headerBg: '#E59312',
      itemId: 'ing_honey',
      bagQty: townState.inventory.ing_honey ?? 0,
      ready: hiveStoredHoney > 0,
      readyLabel:
        hiveStoredHoney > 0 ? `Thu mật (${hiveStoredHoney} hũ)` : 'Chưa có hũ mật',
      waitText:
        hiveStoredHoney >= HIVE_MAX_HONEY
          ? `Tổ đầy mật (${hiveStoredHoney}/${HIVE_MAX_HONEY} hũ)`
          : activeBushes.length === 0
            ? `Kho: ${hiveStoredHoney}/${HIVE_MAX_HONEY} hũ · Cần Bụi Hoa Mật`
            : `Kho: ${hiveStoredHoney}/${HIVE_MAX_HONEY} hũ · Giọt ${hiveNectarBuffer}/${HIVE_NECTAR_PER_JAR} (${nextDropRemSec}s)`,
      onCollect: onCollectHoney,
      icon: Sparkles,
    },
  }[animalKind];

  const ActionIcon = cfg.icon;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/45 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label={cfg.title}
        style={{ borderColor: cfg.border }}
        className="w-[min(370px,100%)] overflow-hidden rounded-3xl border-[3px] bg-[#FFFDF7] shadow-2xl"
      >
        <header
          style={{ backgroundColor: cfg.headerBg }}
          className="flex items-center justify-between px-4 py-2.5 text-white"
        >
          <div className="flex items-center gap-2">
            <ActionIcon className="h-4.5 w-4.5" />
            <h2 className="font-display text-sm font-extrabold">{cfg.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-3 p-4">
          <div className="flex items-center gap-3">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#E5D7C3] bg-[#FAF4E8]">
              <Item3DIcon itemId={cfg.itemId} className="h-11 w-11" />
              <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1.5 text-[9.5px] font-extrabold tabular-nums text-white">
                x{cfg.bagQty}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold tabular-nums text-[#2D2620]">
                {cfg.waitText}
              </p>
              {care ? (
                <p
                  className={`mt-0.5 text-[11px] font-bold ${
                    care.sick
                      ? 'text-[#B91C1C]'
                      : !care.fed
                        ? 'text-[#B45309]'
                        : 'text-[#15803D]'
                  }`}
                >
                  {care.sick
                    ? 'Tình trạng: Đang ốm (cần Thuốc thú y)'
                    : !care.fed
                      ? 'Tình trạng: Đói (tạo chậm x2.5)'
                      : 'Tình trạng: Khỏe & no'}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] font-bold text-[#7C5B20]">
                  {activeBushes.length > 0
                    ? `${activeBushes.length} bụi nở · còn ${totalNectarDrops} giọt mật`
                    : 'Chưa có Bụi Hoa Mật đang nở quanh cây — ong tạm nghỉ!'}
                </p>
              )}
            </div>
          </div>

          {animalKind === 'hive' && (
            <div className="rounded-2xl border border-[#F3DFA8] bg-[#FEF9EC] p-2.5 text-[11px] font-bold text-[#784A0E]">
              <div className="flex items-center justify-between">
                <span>Mật đã tích trong tổ</span>
                <span className="tabular-nums">
                  {hiveStoredHoney}/{HIVE_MAX_HONEY} hũ
                </span>
              </div>
              <div className="mt-1.5 flex gap-1">
                {Array.from({ length: HIVE_MAX_HONEY }, (_, i) => (
                  <div
                    key={i}
                    className={`h-2 flex-1 rounded-full ${
                      i < hiveStoredHoney ? 'bg-[#E59312]' : 'bg-[#EADBC0]'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-[10px] font-semibold text-[#8E6528]">
                Mỗi {HIVE_NECTAR_PER_JAR} giọt mật từ bụi hoa tạo thành 1 hũ Mật Ong.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              disabled={!cfg.ready}
              onClick={cfg.onCollect}
              style={
                cfg.ready
                  ? { backgroundColor: cfg.headerBg }
                  : undefined
              }
              className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold whitespace-nowrap ${
                cfg.ready
                  ? 'text-white shadow-sm active:scale-95'
                  : 'cursor-not-allowed bg-[#EAE2D4] text-[#8F8070]'
              }`}
            >
              <ActionIcon className="h-4 w-4" />
              <span>{cfg.readyLabel}</span>
            </button>

            {animalKind === 'hive' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {onStartPlaceBush && (
                    <button
                      type="button"
                      disabled={bushInBag <= 0}
                      onClick={() => {
                        onStartPlaceBush();
                        onClose();
                      }}
                      className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold whitespace-nowrap ${
                        bushInBag > 0
                          ? 'bg-[#4E9653] text-white hover:bg-[#3F7E44] active:scale-95'
                          : 'cursor-not-allowed bg-[#EAE2D4] text-[#8F8070]'
                      }`}
                    >
                      <Flower2 className="h-3.5 w-3.5" />
                      <span>Đặt bụi hoa ({bushInBag})</span>
                    </button>
                  )}

                  {onBuyNectarBush && (
                    <button
                      type="button"
                      disabled={townState.xuMay < nectarCost}
                      onClick={onBuyNectarBush}
                      className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold whitespace-nowrap ${
                        townState.xuMay >= nectarCost
                          ? 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-95'
                          : 'cursor-not-allowed bg-[#EAE2D4] text-[#8F8070]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Mua bụi · {nectarCost} Xu</span>
                    </button>
                  )}
                </div>
                <p className="text-center text-[10.5px] font-semibold text-[#6B5D50]">
                  Hiện có {activeBushes.length} bụi ({totalNectarDrops} giọt mật) · Hút hết mật bụi hoa sẽ tự biến mất.
                </p>
              </div>
            )}

            {animalKind !== 'hive' && care && (!care.fed || care.sick) && (
              <div className="grid grid-cols-2 gap-2">
                {!care.fed && (
                  <button
                    type="button"
                    disabled={feedCount <= 0}
                    onClick={() => onFeedAnimalGroup(animalKind, 'item_animal_feed')}
                    className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold whitespace-nowrap ${
                      feedCount > 0
                        ? 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-95'
                        : 'cursor-not-allowed bg-[#EAE2D4] text-[#8F8070]'
                    }`}
                  >
                    <Utensils className="h-3.5 w-3.5" />
                    <span>Cho ăn (có {feedCount})</span>
                  </button>
                )}
                {care.sick && (
                  <button
                    type="button"
                    disabled={medCount <= 0}
                    onClick={() => onCureAnimalGroup(animalKind)}
                    className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold whitespace-nowrap ${
                      medCount > 0
                        ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C] active:scale-95'
                        : 'cursor-not-allowed bg-[#EAE2D4] text-[#8F8070]'
                    }`}
                  >
                    <HeartPulse className="h-3.5 w-3.5" />
                    <span>Chữa bệnh (có {medCount})</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
