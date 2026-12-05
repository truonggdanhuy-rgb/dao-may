import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Coins,
  Gift,
  PackageCheck,
  Trash2,
  X,
} from 'lucide-react';
import { TownPlayerState, getItemDisplayName } from '../types/townSystem';
import {
  MONKI_MAX_DAILY_ORDERS,
  MONKI_MILESTONES,
  MonkiDeliveryPreview,
  MonkiOrderSlot,
  previewMonkiOrderDelivery,
} from '../features/orders/monkiOrders';
import { CropMutationVariant, getCropById } from '../features/farming/farmingCatalog';
import { Item3DIcon } from './Item3DIcon';

interface MonkiOrderModalProps {
  open: boolean;
  townState: TownPlayerState;
  nowMs: number;
  onDeliverOrder: (slotIndex: number) => void;
  onTearOrder: (slotIndex: number) => void;
  onClaimMilestone: (milestoneCount: number) => void;
  onClose: () => void;
}

function getMutationLabel(variant: CropMutationVariant): string {
  if (variant === 'rainbow') return 'Cầu Vồng';
  if (variant === 'gold') return 'Vàng Hiếm';
  if (variant === 'giant') return 'Khổng Lồ';
  return 'Thường';
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MonkiOrderModal: React.FC<MonkiOrderModalProps> = ({
  open,
  townState,
  nowMs,
  onDeliverOrder,
  onTearOrder,
  onClaimMilestone,
  onClose,
}) => {
  const [confirmMutatedSlot, setConfirmMutatedSlot] = useState<{
    slotIndex: number;
    title: string;
    rewardXu: number;
    preview: MonkiDeliveryPreview;
  } | null>(null);

  const slots: MonkiOrderSlot[] = townState.monkiOrders ?? [];
  const dailyCount = Math.min(MONKI_MAX_DAILY_ORDERS, townState.monkiDailyCount ?? 0);
  const dailyFull = dailyCount >= MONKI_MAX_DAILY_ORDERS;
  const claimedSet = useMemo(
    () => new Set(townState.monkiClaimedMilestones ?? []),
    [townState.monkiClaimedMilestones],
  );

  const mutatedCountByItemId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of townState.mutatedCropBasket) {
      const itemId = getCropById(m.cropId)?.harvestItemId;
      if (itemId) {
        map[itemId] = (map[itemId] ?? 0) + 1;
      }
    }
    return map;
  }, [townState.mutatedCropBasket]);

  if (!open) return null;

  const progressPct = Math.min(100, (dailyCount / MONKI_MAX_DAILY_ORDERS) * 100);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#231910]/45 p-2"
      onPointerDown={onClose}
    >
      <section
        aria-label="Đơn hàng Monki"
        onPointerDown={(e) => e.stopPropagation()}
        className="relative flex w-[min(800px,calc(100vw-12px))] flex-col overflow-hidden rounded-3xl border-[3px] border-[#C97B36] bg-[#FFFDF7] shadow-2xl"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-2 border-b border-[#EEDCC3] bg-gradient-to-r from-[#8D5025] to-[#B96A30] px-3.5 py-2 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-[#2CB1A6] shadow-xs">
              <PackageCheck className="h-4.5 w-4.5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display truncate text-sm font-extrabold leading-tight">
                  Xe Hàng Monki
                </h2>
                <span className="hidden rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold sm:inline-block">
                  8 Đơn Liên Hoàn
                </span>
              </div>
              <p className="truncate text-[10px] font-medium text-[#FFF2DF]">
                Thu mua món ăn, nông sản &amp; đặc sản thung lũng theo đúng giá niêm yết
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#F5D692] bg-[#FFF6DC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92540F] tabular-nums">
              <Coins className="h-3.5 w-3.5 text-[#D97706]" />
              {townState.xuMay} Xu
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng đơn hàng Monki"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* 2 Rows x 4 Order Slips Grid (No Vertical Scrolling) */}
        <div className="grid grid-cols-4 gap-1.5 bg-[#FAF2E4] p-2 sm:gap-2 sm:p-2.5">
          {slots.map((slot) => {
            const order = slot.order;
            if (!order) {
              const remainMs = slot.cooldownUntil ? Math.max(0, slot.cooldownUntil - nowMs) : 0;
              return (
                <div
                  key={slot.slotIndex}
                  className="flex min-h-[126px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8C2A3] bg-[#F5EAD8]/80 p-2 text-center sm:min-h-[144px]"
                >
                  <Clock className="mb-1 h-5 w-5 text-[#A07C55]" />
                  <span className="text-[10px] font-extrabold text-[#73573B]">
                    Đơn mới sau
                  </span>
                  <span className="mt-0.5 rounded-lg bg-[#FFFDF7] px-2 py-0.5 font-mono text-xs font-black text-[#A14F1C] tabular-nums shadow-2xs">
                    {formatCountdown(remainMs)}
                  </span>
                </div>
              );
            }

            const preview = previewMonkiOrderDelivery(townState, order);
            const usesMutated = preview.canDeliver && preview.mutatedConsumed.length > 0;
            const totalRewardXu = order.rewardXu + (usesMutated ? preview.mutatedExtraXu : 0);

            return (
              <div
                key={order.id}
                className={`flex min-h-[126px] flex-col justify-between rounded-2xl border-2 p-1.5 shadow-xs transition-colors sm:min-h-[144px] sm:p-2 ${
                  usesMutated && !dailyFull
                    ? 'border-[#D97706] bg-[#FFFBEB]'
                    : preview.canDeliver && !dailyFull
                      ? 'border-[#5EB889] bg-[#FFFDF8]'
                      : 'border-[#E6D5BD] bg-[#FFFDF7]'
                }`}
              >
                {/* Slip Top */}
                <div>
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="line-clamp-1 text-[9.5px] font-extrabold text-[#4D3723] sm:text-[10.5px]">
                      {order.title}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FEF3C7] px-1.5 py-[1px] text-[9.5px] font-black text-[#9A5512] tabular-nums">
                      +{totalRewardXu}
                      <Coins className="h-2.5 w-2.5 text-[#D97706]" />
                    </span>
                  </div>

                  {/* Items List */}
                  <div className="space-y-1">
                    {order.items.map((req) => {
                      const isDish = req.itemId.startsWith('dish_');
                      const normalHave = isDish
                        ? (townState.dishInventory[req.itemId] ?? 0)
                        : (townState.inventory[req.itemId] ?? 0);
                      const mutHave = isDish ? 0 : (mutatedCountByItemId[req.itemId] ?? 0);
                      const totalHave = normalHave + mutHave;
                      const enoughTotal = totalHave >= req.qty;
                      const needsMutatedHere = enoughTotal && normalHave < req.qty && mutHave > 0;

                      return (
                        <div
                          key={req.itemId}
                          className="flex items-center justify-between gap-1 rounded-lg bg-[#F7EFE2] px-1 py-0.5"
                        >
                          <div className="flex min-w-0 items-center gap-1">
                            <Item3DIcon itemId={req.itemId} className="h-4.5 w-4.5 shrink-0 sm:h-5 sm:w-5" />
                            <span className="truncate text-[9.5px] font-bold text-[#3B2C1E] sm:text-[10px]">
                              {getItemDisplayName(req.itemId)}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 rounded px-1 text-[9px] font-extrabold tabular-nums ${
                              needsMutatedHere
                                ? 'bg-[#FEF3C7] text-[#B45309]'
                                : enoughTotal
                                  ? 'bg-[#DCFCE7] text-[#15803D]'
                                  : 'bg-[#FEE2E2] text-[#B91C1C]'
                            }`}
                          >
                            {Math.min(totalHave, 99)}/{req.qty}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Slip Actions */}
                <div className="mt-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!preview.canDeliver || dailyFull}
                    onClick={() => {
                      if (!preview.canDeliver || dailyFull) return;
                      if (preview.mutatedConsumed.length > 0) {
                        setConfirmMutatedSlot({
                          slotIndex: slot.slotIndex,
                          title: order.title,
                          rewardXu: totalRewardXu,
                          preview,
                        });
                        return;
                      }
                      onDeliverOrder(slot.slotIndex);
                    }}
                    className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1 text-[10px] font-extrabold transition-transform ${
                      dailyFull
                        ? 'bg-[#E5DAC7] text-[#8C7B6B]'
                        : preview.canDeliver
                          ? usesMutated
                            ? 'bg-[#D97706] text-white shadow-xs hover:bg-[#B45309] active:scale-95'
                            : 'bg-[#2B8A5E] text-white shadow-xs hover:bg-[#23714D] active:scale-95'
                          : 'bg-[#EAE0CE] text-[#9A8A79]'
                    }`}
                  >
                    <span>{dailyFull ? 'Hết lượt' : usesMutated ? 'Giao (!)' : 'Giao'}</span>
                  </button>

                  <button
                    type="button"
                    title="Xé đơn (hồi đơn mới sau 10 phút)"
                    aria-label="Xé đơn"
                    onClick={() => onTearOrder(slot.slotIndex)}
                    className="flex items-center justify-center gap-0.5 rounded-xl border border-[#E5C9C4] bg-[#FDF2F0] px-1.5 py-1 text-[9.5px] font-extrabold text-[#B94032] hover:bg-[#FCE2DE] active:scale-95"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span className="hidden sm:inline">Xé</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Daily Progress Bar & 3 Milestone Rewards */}
        <footer className="border-t border-[#EEDCC3] bg-[#FFFDF7] px-3.5 py-2">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#4D3723]">
              <Gift className="h-3.5 w-3.5 text-[#D97706]" />
              <span>
                Đơn hôm nay:{' '}
                <b className="text-[#B45309] tabular-nums">
                  {dailyCount}/{MONKI_MAX_DAILY_ORDERS}
                </b>
              </span>
              {dailyFull && (
                <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[9.5px] font-extrabold text-[#92400E]">
                  Đã đạt tối đa hôm nay!
                </span>
              )}
            </div>

            {/* 3 Milestone Buttons */}
            <div className="flex items-center gap-1.5">
              {MONKI_MILESTONES.map((m) => {
                const reached = dailyCount >= m.count;
                const claimed = claimedSet.has(m.count);
                return (
                  <button
                    key={m.count}
                    type="button"
                    disabled={!reached || claimed}
                    onClick={() => {
                      if (reached && !claimed) {
                        onClaimMilestone(m.count);
                      }
                    }}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold tabular-nums transition-transform ${
                      claimed
                        ? 'border-[#B6E0C8] bg-[#ECF9F1] text-[#1E6B43]'
                        : reached
                          ? 'animate-pulse border-[#D97706] bg-[#F59E0B] text-white shadow-xs active:scale-95'
                          : 'border-[#E6D5BD] bg-[#FAF2E4] text-[#8A735A]'
                    }`}
                  >
                    {claimed ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Mốc {m.count}</span>
                      </>
                    ) : reached ? (
                      <>
                        <Gift className="h-3 w-3" />
                        <span>Nhận +{m.bonusXu} Xu</span>
                      </>
                    ) : (
                      <span>
                        {m.count} đơn (+{m.bonusXu} Xu)
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Progress Bar with Tick Markers at 5 (25%), 10 (50%), 20 (100%) */}
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#EFE3CF]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4FB881] via-[#3BA573] to-[#D97706] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
            {MONKI_MILESTONES.slice(0, 2).map((m) => (
              <div
                key={m.count}
                style={{ left: `${(m.count / MONKI_MAX_DAILY_ORDERS) * 100}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-white/80"
              />
            ))}
          </div>
        </footer>

        {/* Mutated Crop Confirmation Overlay */}
        {confirmMutatedSlot && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center bg-[#231910]/55 p-3"
            onPointerDown={() => setConfirmMutatedSlot(null)}
          >
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="w-full max-w-[375px] rounded-2xl border-2 border-[#D97706] bg-[#FFFDF7] p-3.5 shadow-2xl"
            >
              <div className="mb-2 flex items-center gap-2 text-[#B45309]">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <h3 className="font-display text-sm font-extrabold">
                  Hết nông sản thường — Dùng đột biến?
                </h3>
              </div>
              <p className="text-[11px] font-medium leading-relaxed text-[#4D3723]">
                Đơn <b>{confirmMutatedSlot.title}</b> đã hết hàng thường nên sẽ giao bằng nông sản đột biến bên dưới. Monki vẫn trả <b>đúng giá trị đột biến</b> (không bị tính giá thường):
              </p>

              <div className="my-2.5 max-h-32 space-y-1 overflow-y-auto rounded-xl border border-[#F2D9AE] bg-[#FFF8EB] p-2">
                {confirmMutatedSlot.preview.mutatedConsumed.map((mut) => (
                  <div
                    key={mut.uid}
                    className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#3B2C1E]"
                  >
                    <span className="truncate">
                      {mut.name} ({mut.weightKg} kg)
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[9.5px] font-extrabold text-[#B45309]">
                        {getMutationLabel(mut.variant)}
                      </span>
                      <span className="rounded-full bg-[#DCFCE7] px-1.5 py-0.5 text-[9.5px] font-black text-[#15803D] tabular-nums">
                        {mut.xuValue} Xu
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmMutatedSlot(null)}
                  className="flex-1 rounded-xl border border-[#DFCEBC] bg-[#FAF2E4] py-2 text-xs font-extrabold text-[#5A4E43] active:scale-95"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const idx = confirmMutatedSlot.slotIndex;
                    setConfirmMutatedSlot(null);
                    onDeliverOrder(idx);
                  }}
                  className="flex-1 rounded-xl bg-[#D97706] py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#B45309] active:scale-95"
                >
                  Xác nhận (+{confirmMutatedSlot.rewardXu} Xu)
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
