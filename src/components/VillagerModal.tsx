import React, { useMemo, useState } from 'react';
import { Gift, Heart, MapPin, MessageCircle, Sparkles, X } from 'lucide-react';
import {
  VillagerFriendshipEntry,
  VillagerSpec,
  getDefaultVillagerFriendship,
  getVillagerHearts,
} from '../features/villagers/villagerCatalog';
import { getItemDisplayName } from '../types/townSystem';
import { getLocalDateKey } from '../features/quests/dailyQuests';
import { CROP_CATALOG } from '../features/farming/farmingCatalog';

interface VillagerModalProps {
  villager: VillagerSpec | null;
  friendship: VillagerFriendshipEntry | undefined;
  inventory: Record<string, number>;
  dishInventory: Record<string, number>;
  onClose: () => void;
  onTalk: (villagerId: string) => string;
  onGiveGift: (
    villagerId: string,
    itemId: string,
    source: 'inventory' | 'dish',
  ) => { ok: boolean; reaction: string; loved: boolean; xuBonus: number };
}

export const VillagerModal: React.FC<VillagerModalProps> = ({
  villager,
  friendship,
  inventory,
  dishInventory,
  onClose,
  onTalk,
  onGiveGift,
}) => {
  const [speechText, setSpeechText] = useState<string | null>(null);
  const [lastVillagerId, setLastVillagerId] = useState<string | null>(null);
  const [giftBanner, setGiftBanner] = useState<{
    text: string;
    loved: boolean;
    xu: number;
  } | null>(null);

  if (villager && villager.id !== lastVillagerId) {
    setLastVillagerId(villager.id);
    setSpeechText(villager.greetings[0] ?? null);
    setGiftBanner(null);
  }

  const entry = friendship ?? getDefaultVillagerFriendship();
  const hearts = getVillagerHearts(entry.points);
  const today = getLocalDateKey();
  const talkedToday = entry.lastTalkDate === today;
  const giftedToday = entry.lastGiftDate === today;

  const giftOptions = useMemo(() => {
    if (!villager) return [];
    const items: {
      id: string;
      name: string;
      qty: number;
      source: 'inventory' | 'dish';
      loved: boolean;
    }[] = [];

    for (const [id, qty] of Object.entries(inventory)) {
      if (qty <= 0) continue;
      if (
        id.startsWith('ing_') ||
        id.startsWith('art_') ||
        id.startsWith('mat_') ||
        id.startsWith('mushroom_')
      ) {
        const cropDef = CROP_CATALOG.find((c) => c.harvestItemId === id);
        items.push({
          id,
          name: cropDef?.harvestName ?? getItemDisplayName(id),
          qty,
          source: 'inventory',
          loved: villager.favoriteGiftIds.includes(id),
        });
      }
    }

    for (const [id, qty] of Object.entries(dishInventory)) {
      if (qty <= 0) continue;
      items.push({
        id,
        name: getItemDisplayName(id),
        qty,
        source: 'dish',
        loved: villager.favoriteGiftIds.includes(id),
      });
    }

    return items.sort((a, b) => Number(b.loved) - Number(a.loved)).slice(0, 12);
  }, [villager, inventory, dishInventory]);

  if (!villager) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-[26px] border-[3px] border-[#E4D4B9] bg-[#FFFDF7] shadow-2xl">
        {/* Header banner */}
        <div
          className="flex items-center justify-between px-4 py-3 text-white"
          style={{ backgroundColor: villager.accentColor }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate font-display text-base font-extrabold">
                {villager.name}
              </h2>
              <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">
                {villager.speciesLabel}
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-white/90">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{villager.areaLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hội thoại cư dân"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/25 text-white hover:bg-white/35 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75dvh] space-y-3 overflow-y-auto p-4">
          {/* Personality & Friendship Hearts */}
          <div className="rounded-2xl border border-[#EADBC5] bg-[#FAF3E6] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-[#6E5641]">
                Tính cách: {villager.personality}
              </span>
              <div className="flex items-center gap-0.5" title={`${entry.points}/100 thân thiết`}>
                {[0, 1, 2, 3, 4].map((idx) => (
                  <Heart
                    key={idx}
                    className={`h-3.5 w-3.5 ${
                      idx < hearts
                        ? 'fill-[#EC4899] text-[#EC4899]'
                        : 'text-[#D6C7B2]'
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="mt-1 text-[11px] font-medium text-[#5A4B3D]">
              {villager.bio}
            </p>
            <p className="mt-1.5 text-[10.5px] font-bold text-[#9A5B13]">
              Sở thích: {villager.hobby} • {villager.favoriteHint}
            </p>
          </div>

          {/* Live Dialogue Bubble */}
          <div className="rounded-2xl border-2 border-[#E7D8C0] bg-white p-3">
            <p className="text-xs font-semibold leading-relaxed text-[#2D2620]">
              “{speechText ?? villager.greetings[0]}”
            </p>
            {giftBanner && (
              <div
                className={`mt-2 flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold ${
                  giftBanner.loved
                    ? 'bg-[#FCE7F3] text-[#BE185D]'
                    : 'bg-[#ECFDF5] text-[#047857]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{giftBanner.text}</span>
              </div>
            )}
          </div>

          {/* Chat Button */}
          <button
            type="button"
            onClick={() => {
              const line = onTalk(villager.id);
              setSpeechText(line);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#469B6C] bg-[#ECFDF5] py-2 font-display text-xs font-extrabold text-[#166534] shadow-sm transition-transform hover:bg-[#DCFCE7] active:scale-98"
          >
            <MessageCircle className="h-4 w-4" />
            <span>
              {talkedToday
                ? 'Tâm sự thêm hôm nay'
                : 'Chào hỏi hôm nay (+10 Thân thiết & +4 Xu)'}
            </span>
          </button>

          {/* Gift Section */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-display text-xs font-extrabold text-[#4A3D31]">
                <Gift className="h-3.5 w-3.5 text-[#E11D48]" />
                Tặng quà kết thân
              </span>
              <span className="text-[10px] font-bold text-[#8B7661]">
                {giftedToday ? 'Đã tặng quà hôm nay' : '1 lần/ngày'}
              </span>
            </div>

            {giftedToday ? (
              <p className="rounded-xl border border-[#EADBC5] bg-[#FAF4E8] px-3 py-2 text-[11px] font-semibold text-[#75624E]">
                {villager.name} vẫn đang vui vì món quà hôm nay rồi! Ngày mai quay lại tặng tiếp nha.
              </p>
            ) : giftOptions.length === 0 ? (
              <p className="rounded-xl border border-[#EADBC5] bg-[#FAF4E8] px-3 py-2 text-[11px] font-semibold text-[#75624E]">
                Túi chưa có nông sản, hoa, nguyên liệu hay món ăn để tặng.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {giftOptions.map((item) => (
                  <button
                    key={`${item.source}:${item.id}`}
                    type="button"
                    onClick={() => {
                      const res = onGiveGift(villager.id, item.id, item.source);
                      if (res.ok) {
                        setSpeechText(res.reaction);
                        setGiftBanner({
                          text: res.loved
                            ? `Món khoái khẩu! +25 Thân thiết & +${res.xuBonus} Xu`
                            : `Cư dân rất vui! +12 Thân thiết & +${res.xuBonus} Xu`,
                          loved: res.loved,
                          xu: res.xuBonus,
                        });
                      }
                    }}
                    className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-left transition-colors active:scale-95 ${
                      item.loved
                        ? 'border-[#F9A8D4] bg-[#FFF1F5] hover:bg-[#FCE7F3]'
                        : 'border-[#E6D9C3] bg-[#FFFDF8] hover:bg-[#F7EFE2]'
                    }`}
                  >
                    <span className="min-w-0 truncate text-[11px] font-bold text-[#2D2620]">
                      {item.loved ? '♥ ' : ''}
                      {item.name}
                    </span>
                    <span className="ml-1 shrink-0 text-[10px] font-extrabold text-[#7D6955]">
                      x{item.qty}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
