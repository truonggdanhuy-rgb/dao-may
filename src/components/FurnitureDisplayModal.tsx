import React, { useMemo, useState } from 'react';
import { Bug, Check, Fish, Plus, Sparkles, X } from 'lucide-react';
import { FURNITURE_BY_ID } from '../data/furnitureCatalog';
import { BUG_CATALOG } from '../features/bugs/bugCatalog';
import { FISH_CATALOG } from '../features/fishing/fishingCatalog';
import { PLUSH_DOLL_CATALOG } from '../three/displayFurniture3d';
import { FurnitureDisplayItem, PlacedFurniture } from '../types/furniture';
import { TownPlayerState } from '../types/townSystem';
import { soundFX } from '../utils/soundEffects';
import { Item3DIcon } from './Item3DIcon';

interface FurnitureDisplayModalProps {
  furniture: PlacedFurniture;
  townState: TownPlayerState;
  onUpdateItems: (items: FurnitureDisplayItem[]) => void;
  onClose: () => void;
}

export const FurnitureDisplayModal: React.FC<FurnitureDisplayModalProps> = ({
  furniture,
  townState,
  onUpdateItems,
  onClose,
}) => {
  const cat = FURNITURE_BY_ID[furniture.catalogId];
  const capacity = cat?.displayCapacity ?? 2;
  const mode: 'doll' | 'fish' | 'insect' =
    cat?.interactive === 'aquarium_display'
      ? 'fish'
      : cat?.interactive === 'insect_display'
        ? 'insect'
        : 'doll';

  const currentItems = furniture.displayItems ?? [];
  const [selectedSlot, setSelectedSlot] = useState<number>(() => {
    for (let i = 0; i < capacity; i++) {
      if (!currentItems.some((entry) => entry.slotIndex === i)) return i;
    }
    return 0;
  });

  const availableFishChoices = useMemo(() => {
    return FISH_CATALOG.filter(
      (f) =>
        (townState.fishRecords[f.id] ?? 0) > 0 ||
        (townState.fishCatchCounts[f.id] ?? 0) > 0 ||
        townState.fishBasket.some((b) => b.fishId === f.id),
    ).map((f) => {
      const recKg = townState.fishRecords[f.id] ?? f.minWeightKg;
      return {
        id: f.id,
        name: f.name,
        metric: recKg,
        metricLabel: `${recKg.toFixed(2)} kg`,
        isRare: f.rarity === 'rare',
      };
    });
  }, [townState.fishRecords, townState.fishCatchCounts, townState.fishBasket]);

  const availableInsectChoices = useMemo(() => {
    return BUG_CATALOG.filter(
      (b) =>
        (townState.bugRecords[b.id] ?? 0) > 0 ||
        (townState.bugCatchCounts[b.id] ?? 0) > 0 ||
        townState.bugBasket.some((i) => i.bugId === b.id),
    ).map((b) => {
      const recKg = townState.bugRecords[b.id] ?? b.minWeightKg;
      return {
        id: b.id,
        name: b.name,
        metric: recKg,
        metricLabel: `${recKg.toFixed(2)} kg`,
        isRare: b.rarity === 'rare',
      };
    });
  }, [townState.bugRecords, townState.bugCatchCounts, townState.bugBasket]);

  const assignToSlot = (itemId: string, metric?: number) => {
    soundFX.sparkle();
    const filtered = currentItems.filter((entry) => entry.slotIndex !== selectedSlot);
    const next: FurnitureDisplayItem[] = [
      ...filtered,
      {
        slotIndex: selectedSlot,
        kind: mode,
        itemId,
        metric,
      },
    ].sort((a, b) => a.slotIndex - b.slotIndex);
    onUpdateItems(next);
    const nextEmpty = Array.from({ length: capacity }, (_, i) => i).find(
      (idx) => idx !== selectedSlot && !next.some((e) => e.slotIndex === idx),
    );
    if (nextEmpty !== undefined) setSelectedSlot(nextEmpty);
  };

  const removeSlot = (slotIdx: number) => {
    soundFX.tap();
    onUpdateItems(currentItems.filter((e) => e.slotIndex !== slotIdx));
    setSelectedSlot(slotIdx);
  };

  const theme =
    mode === 'fish'
      ? {
          border: 'border-[#4D92B6]',
          bg: 'from-[#0D2B3E] via-[#133A52] to-[#0A2231]',
          headerBg: 'bg-[#103349]',
          emptyText:
            'Chưa câu được loài cá nào. Hãy cầm Cần Câu ra vùng nước để mở khóa bộ sưu tập cá nhé!',
        }
      : mode === 'insect'
        ? {
            border: 'border-[#549C62]',
            bg: 'from-[#183121] via-[#1F3F2B] to-[#13261A]',
            headerBg: 'bg-[#193322]',
            emptyText:
              'Chưa bắt được bọ hoặc bướm nào. Hãy cầm Vợt Bắt Bọ đi rón rén bắt sinh vật quanh đảo nhé!',
          }
        : {
            border: 'border-[#D99BB6]',
            bg: 'from-[#3A2230] via-[#482B3C] to-[#2B1924]',
            headerBg: 'bg-[#462939]',
            emptyText: 'Chưa có thú nhồi bông để trưng bày.',
          };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-[3px] ${theme.border} bg-gradient-to-b ${theme.bg} text-white shadow-2xl`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center justify-between border-b border-white/10 ${theme.headerBg} px-4 py-3`}
        >
          <div>
            <h2 className="font-display text-sm font-black text-white">
              {cat?.name ?? 'Trưng Bày'}
            </h2>
            <p className="text-[11px] font-semibold text-white/75">
              Chạm chọn ô trưng bày ({currentItems.length}/{capacity} đã đặt)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            aria-label="Đóng tủ trưng bày"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
          <div>
            <p className="mb-1.5 text-[10.5px] font-black uppercase tracking-wider text-white/65">
              Các ô trưng bày trong tủ
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Array.from({ length: capacity }, (_, idx) => {
                const entry = currentItems.find((e) => e.slotIndex === idx);
                const isSelected = selectedSlot === idx;
                let itemName = '';
                let dollMeta = null;
                if (entry) {
                  if (mode === 'doll') {
                    dollMeta =
                      PLUSH_DOLL_CATALOG.find((d) => d.id === entry.itemId) ?? null;
                    itemName = dollMeta?.name ?? entry.itemId;
                  } else if (mode === 'fish') {
                    itemName =
                      FISH_CATALOG.find((f) => f.id === entry.itemId)?.name ??
                      entry.itemId;
                  } else {
                    itemName =
                      BUG_CATALOG.find((b) => b.id === entry.itemId)?.name ??
                      entry.itemId;
                  }
                }
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      soundFX.tap();
                      setSelectedSlot(idx);
                    }}
                    className={`relative flex min-h-[78px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 p-2 text-center transition ${
                      isSelected
                        ? 'border-amber-300 bg-white/15 shadow-md'
                        : entry
                          ? 'border-white/25 bg-black/25'
                          : 'border-dashed border-white/20 bg-black/15 hover:bg-white/5'
                    }`}
                  >
                    <span className="absolute top-1.5 left-2 text-[9.5px] font-black text-white/50">
                      #{idx + 1}
                    </span>
                    {entry ? (
                      <>
                        {mode === 'doll' ? (
                          <span
                            className="mb-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white/70 shadow-xs"
                            style={{
                              backgroundColor: dollMeta?.primaryColor ?? '#F9A8D4',
                            }}
                          >
                            <Sparkles className="h-4 w-4 text-white drop-shadow-xs" />
                          </span>
                        ) : (
                          <div className="mb-1 flex h-8 w-8 items-center justify-center">
                            <Item3DIcon itemId={entry.itemId} className="h-7 w-7" />
                          </div>
                        )}
                        <div className="line-clamp-1 text-[11px] font-black text-white">
                          {itemName}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSlot(idx);
                          }}
                          className="mt-1 rounded-md bg-white/15 px-2 py-0.5 text-[9.5px] font-bold text-rose-200 hover:bg-rose-500/35"
                        >
                          Gỡ ra
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-white/55">
                        <Plus className="h-4 w-4" />
                        <span className="text-[10.5px] font-bold">
                          {isSelected ? 'Đang chọn ô này' : 'Chạm để chọn'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3">
            <div className="text-[11px] font-black uppercase tracking-wider text-white/65">
              {mode === 'doll'
                ? `Thú bông sưu tầm (${PLUSH_DOLL_CATALOG.length})`
                : mode === 'fish'
                  ? `Cá đã câu được (${availableFishChoices.length})`
                  : `Bọ & Bướm đã bắt (${availableInsectChoices.length})`}
            </div>

            {mode === 'doll' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {PLUSH_DOLL_CATALOG.map((doll) => (
                  <button
                    key={doll.id}
                    type="button"
                    onClick={() => assignToSlot(doll.id)}
                    className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-2 text-left transition hover:bg-white/15 active:scale-95"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-white/70"
                      style={{ backgroundColor: doll.primaryColor }}
                    >
                      <Sparkles className="h-5 w-5 text-white drop-shadow-xs" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span
                        className="inline-block rounded px-1.5 py-0.5 text-[9px] font-black text-stone-900"
                        style={{ backgroundColor: doll.accentColor }}
                      >
                        Thú bông 3D
                      </span>
                      <div className="mt-0.5 truncate text-xs font-black text-white">
                        {doll.name}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {mode === 'fish' &&
              (availableFishChoices.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-black/25 p-4 text-center text-xs font-semibold text-white/70">
                  <Fish className="h-6 w-6 text-[#7DD3FC]" />
                  <p>{theme.emptyText}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {availableFishChoices.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => assignToSlot(f.id, f.metric)}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-white/10 px-2.5 py-2 text-left transition hover:bg-white/15 active:scale-95"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Item3DIcon itemId={f.id} className="h-7 w-7 shrink-0" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-white">
                            {f.name}
                          </div>
                          <div className="text-[10px] font-semibold text-[#BAE6FD]">
                            {f.metricLabel}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg border px-2 py-0.5 text-[9.5px] font-black ${
                          f.isRare
                            ? 'border-amber-300/60 bg-amber-400/20 text-amber-200'
                            : 'border-sky-300/40 bg-sky-400/15 text-sky-100'
                        }`}
                      >
                        {f.isRare ? 'Hiếm' : 'Thường'}
                      </span>
                    </button>
                  ))}
                </div>
              ))}

            {mode === 'insect' &&
              (availableInsectChoices.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-black/25 p-4 text-center text-xs font-semibold text-white/70">
                  <Bug className="h-6 w-6 text-[#86EFAC]" />
                  <p>{theme.emptyText}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {availableInsectChoices.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => assignToSlot(b.id, b.metric)}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-white/10 px-2.5 py-2 text-left transition hover:bg-white/15 active:scale-95"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Item3DIcon itemId={b.id} className="h-7 w-7 shrink-0" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-white">
                            {b.name}
                          </div>
                          <div className="text-[10px] font-semibold text-[#BBF7D0]">
                            {b.metricLabel}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg border px-2 py-0.5 text-[9.5px] font-black ${
                          b.isRare
                            ? 'border-amber-300/60 bg-amber-400/20 text-amber-200'
                            : 'border-emerald-300/40 bg-emerald-400/15 text-emerald-100'
                        }`}
                      >
                        {b.isRare ? 'Hiếm' : 'Thường'}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
          </div>
        </div>

        <div className="border-t border-white/10 bg-black/25 px-4 py-2.5">
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-amber-300 py-2.5 text-xs font-black text-stone-900 active:scale-95"
          >
            <Check className="h-4 w-4" />
            <span>Hoàn Tất Trưng Bày</span>
          </button>
        </div>
      </div>
    </div>
  );
};
