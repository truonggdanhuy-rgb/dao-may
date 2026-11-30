import React, { useMemo, useState } from 'react';
import {
  Axe,
  Backpack,
  Bug,
  Fish,
  Hammer,
  Package,
  Pickaxe,
  X,
} from 'lucide-react';
import {
  BLACKSMITH_CATALOG,
  GROCERY_CATALOG,
  MAX_TOOL_STACK,
  TOOL_CATALOG,
  ToolCategory,
  ToolId,
  TownPlayerState,
  getItemDisplayName,
  getToolDef,
  isRepairableTool,
} from '../types/townSystem';
import { Item3DIcon } from './Item3DIcon';

export type BackpackTab = 'bag' | 'equip';
type BagCategoryFilter = 'gather' | 'farm' | 'fish' | 'bug' | 'crafted';
type EquipCategoryFilter = 'all' | ToolCategory;

interface BackpackModalProps {
  open: boolean;
  activeTab: BackpackTab;
  onChangeTab: (tab: BackpackTab) => void;
  onClose: () => void;
  townState: TownPlayerState;
  onEquipTool: (toolId: ToolId | null) => void;
  onRepairTool?: (toolId: ToolId) => void;
}

const GATHER_IDS = new Set(['mat_wood', 'mat_stone']);

const FARM_MAT_IDS = new Set([
  'ing_flour',
  'ing_apple',
  'ing_berry',
  'ing_honey',
  'seed_strawberry',
  'seed_wheat',
  'mat_cloth',
  'mat_iron',
  'mat_crystal',
]);

export const BackpackModal: React.FC<BackpackModalProps> = ({
  open,
  activeTab,
  onChangeTab,
  onClose,
  townState,
  onEquipTool,
  onRepairTool,
}) => {
  const [bagFilter, setBagFilter] = useState<BagCategoryFilter>('gather');
  const [equipFilter, setEquipFilter] = useState<EquipCategoryFilter>('all');

  const bagItems = useMemo(() => {
    const list: { id: string; name: string; qty: number; cat: BagCategoryFilter }[] = [];

    for (const [id, qty] of Object.entries(townState.inventory)) {
      if (qty <= 0) continue;
      const cat: BagCategoryFilter = GATHER_IDS.has(id)
        ? 'gather'
        : FARM_MAT_IDS.has(id)
          ? 'farm'
          : GROCERY_CATALOG.some((g) => g.id === id) ||
              BLACKSMITH_CATALOG.some((b) => b.id === id)
            ? 'farm'
            : 'gather';
      list.push({ id, name: getItemDisplayName(id), qty, cat });
    }

    for (const [name, qty] of Object.entries(townState.craftedProducts)) {
      if (qty <= 0) continue;
      list.push({ id: `crafted:${name}`, name, qty, cat: 'crafted' });
    }

    return list.filter((it) => it.cat === bagFilter);
  }, [townState.inventory, townState.craftedProducts, bagFilter]);

  const equippedToolId = townState.equippedToolId;
  const equippedStack = equippedToolId ? townState.toolStacks[equippedToolId] : undefined;
  const equippedDef = equippedToolId ? getToolDef(equippedToolId) : null;

  const filteredTools = useMemo(() => {
    if (equipFilter === 'all') return TOOL_CATALOG;
    return TOOL_CATALOG.filter((t) => t.category === equipFilter);
  }, [equipFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#2D2620]/30 p-3 sm:items-center"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Túi đồ Đảo Mây"
        className="flex max-h-[min(84dvh,540px)] w-[min(450px,100%)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#C99B62] bg-[#FFFDF7] shadow-2xl"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-2 bg-[#D98B48] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
              <Backpack className="h-4.5 w-4.5" />
            </span>
            <h2 className="font-display text-sm font-extrabold">Túi đồ</h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-extrabold text-[#92400E]">
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
              {townState.xuMay} Xu
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng túi đồ"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Primary Tabs: Túi đồ | Trang bị */}
        <div className="border-b border-[#EFE6D6] bg-[#FAF4E8] px-3 py-2">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#EDE2CF] p-1">
            <button
              type="button"
              onClick={() => onChangeTab('bag')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                activeTab === 'bag'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-sm'
                  : 'text-[#6B5D50] hover:text-[#2D2620]'
              }`}
            >
              <Package className="h-3.5 w-3.5 text-[#D98B48]" />
              <span>Vật phẩm</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('equip')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                activeTab === 'equip'
                  ? 'bg-[#FFFDF7] text-[#2D2620] shadow-sm'
                  : 'text-[#6B5D50] hover:text-[#2D2620]'
              }`}
            >
              <Hammer className="h-3.5 w-3.5 text-[#A14635]" />
              <span>Trang bị</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {activeTab === 'bag' ? (
            <div className="space-y-2.5">
              {/* Single-row 5 category tabs */}
              <div className="flex w-full items-center gap-1">
                {(
                  [
                    ['gather', 'Thu thập'],
                    ['farm', 'N.sản & N.liệu'],
                    ['fish', 'Giỏ cá'],
                    ['bug', 'Côn trùng'],
                    ['crafted', 'T.phẩm'],
                  ] as [BagCategoryFilter, string][]
                ).map(([fid, label]) => (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => setBagFilter(fid)}
                    className={`flex-1 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-center text-[10px] font-bold transition-colors sm:text-[10.5px] ${
                      bagFilter === fid
                        ? 'bg-[#D98B48] text-white shadow-xs'
                        : 'bg-[#F3E9D8] text-[#5A4E43] hover:bg-[#E8DBC6]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {bagFilter === 'fish' ? (
                townState.fishBasket.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD2BD] bg-[#FAF4E8] py-10 text-center">
                    <Fish className="mb-1.5 h-7 w-7 text-[#7FB3C8]" />
                    <p className="text-xs font-bold text-[#7A6350]">
                      Giỏ cá đang trống
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {[...townState.fishBasket].reverse().map((fish) => (
                      <div
                        key={fish.uid}
                        className="flex items-center gap-2 rounded-2xl border border-[#CBE4EE] bg-[#F2FAFD] p-2 shadow-xs"
                      >
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFFDF7]">
                          <Item3DIcon itemId={fish.fishId} className="h-10 w-10" />
                          <span
                            className={`absolute -bottom-1 -right-1 rounded px-1 py-0.5 text-[8.5px] font-extrabold text-white ${
                              fish.rarity === 'rare' ? 'bg-[#D97706]' : 'bg-[#2B82A6]'
                            }`}
                          >
                            {fish.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="truncate text-[11px] font-extrabold text-[#2D2620]">
                            {fish.name}
                          </p>
                          <p className="text-[10px] font-bold tabular-nums text-[#5A4E43]">
                            {fish.weightKg.toFixed(2)} kg
                          </p>
                          <p className="text-[10px] font-extrabold tabular-nums text-[#92400E]">
                            {fish.xuValue} Xu
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : bagFilter === 'bug' ? (
                townState.bugBasket.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBE5D6] bg-[#F2FBF6] py-10 text-center">
                    <Bug className="mb-1.5 h-7 w-7 text-[#6CC59A]" />
                    <p className="text-xs font-bold text-[#3E6B54]">
                      Chưa bắt được côn trùng
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {[...townState.bugBasket].reverse().map((bug) => (
                      <div
                        key={bug.uid}
                        className="flex items-center gap-2 rounded-2xl border border-[#C6E8D4] bg-[#F2FBF6] p-2 shadow-xs"
                      >
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFFDF7]">
                          <Item3DIcon itemId={bug.bugId} className="h-10 w-10" />
                          <span
                            className={`absolute -bottom-1 -right-1 rounded px-1 py-0.5 text-[8.5px] font-extrabold text-white ${
                              bug.rarity === 'rare' ? 'bg-[#D97706]' : 'bg-[#2B7A57]'
                            }`}
                          >
                            {bug.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="truncate text-[11px] font-extrabold text-[#2D2620]">
                            {bug.name}
                          </p>
                          <p className="text-[10px] font-bold tabular-nums text-[#5A4E43]">
                            {bug.weightKg.toFixed(2)} kg
                          </p>
                          <p className="text-[10px] font-extrabold tabular-nums text-[#92400E]">
                            {bug.xuValue} Xu
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : bagItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD2BD] bg-[#FAF4E8] py-10 text-center">
                  <Package className="mb-1.5 h-7 w-7 text-[#C0AF98]" />
                  <p className="text-xs font-bold text-[#7A6350]">
                    Chưa có vật phẩm
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {bagItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col items-center rounded-2xl border border-[#E6DAC6] bg-[#FAF4E8] p-2 text-center shadow-xs"
                    >
                      <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFFDF7]">
                        <Item3DIcon itemId={item.id} className="h-12 w-12" />
                        <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
                          x{item.qty}
                        </span>
                      </div>
                      <span className="mt-1.5 line-clamp-2 text-[10.5px] font-bold leading-tight text-[#2D2620]">
                        {item.name}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Active Equipped Slot */}
              <div className="flex items-center justify-between gap-2.5 rounded-2xl border-2 border-[#E2D3BC] bg-[#F7EFE2] px-3 py-2">
                {equippedDef && equippedStack && equippedStack.count > 0 ? (
                  <>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#DFD2BD] bg-[#FFFDF7]">
                        <Item3DIcon itemId={equippedDef.id} className="h-10 w-10" />
                        <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1 text-[9.5px] font-extrabold text-white">
                          x{equippedStack.count}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#2D2620]">
                          {equippedDef.name}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#DFD2BD]">
                            <div
                              className={`h-full rounded-full transition-all ${
                                equippedStack.currentDurability <= 0
                                  ? 'bg-[#DC2626]'
                                  : 'bg-[#469B6C]'
                              }`}
                              style={{
                                width: `${Math.round(
                                  (equippedStack.currentDurability /
                                    equippedDef.maxDurability) *
                                    100,
                                )}%`,
                              }}
                            />
                          </div>
                          <span
                            className={`text-[10px] font-bold tabular-nums ${
                              equippedStack.currentDurability <= 0
                                ? 'text-[#DC2626]'
                                : 'text-[#5A4E43]'
                            }`}
                          >
                            {equippedStack.currentDurability <= 0
                              ? 'Đã hỏng'
                              : `${equippedStack.currentDurability}/${equippedDef.maxDurability}`}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {isRepairableTool(equippedDef.id) &&
                        equippedStack.currentDurability <= 0 &&
                        onRepairTool && (
                          <button
                            type="button"
                            onClick={() => onRepairTool(equippedDef.id)}
                            className="rounded-xl bg-[#D97706] px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-xs active:scale-95"
                          >
                            Sửa • 1 Xu
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => onEquipTool(null)}
                        className="rounded-xl bg-[#E8DBC6] px-2.5 py-1.5 text-[11px] font-extrabold text-[#4B3F35] hover:bg-[#DFCEB3] active:scale-95"
                      >
                        Cất
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="py-1 text-xs font-bold text-[#7A6350]">
                    Chạm vào công cụ bên dưới để cầm trên tay
                  </p>
                )}
              </div>

              {/* Category Tabs (ready for future skin collections: Rìu, Cuốc, Cần câu, Vợt) */}
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEquipFilter('all')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    equipFilter === 'all'
                      ? 'bg-[#A14635] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setEquipFilter('axe')}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    equipFilter === 'axe'
                      ? 'bg-[#A14635] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Axe className="h-3 w-3" />
                  <span>Rìu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEquipFilter('pickaxe')}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    equipFilter === 'pickaxe'
                      ? 'bg-[#A14635] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Pickaxe className="h-3 w-3" />
                  <span>Cuốc</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEquipFilter('fishing_rod')}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    equipFilter === 'fishing_rod'
                      ? 'bg-[#2B82A6] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Fish className="h-3 w-3" />
                  <span>Cần câu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEquipFilter('bug_net')}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    equipFilter === 'bug_net'
                      ? 'bg-[#2B7A57] text-white'
                      : 'bg-[#F3E9D8] text-[#5A4E43]'
                  }`}
                >
                  <Bug className="h-3 w-3" />
                  <span>Vợt</span>
                </button>
              </div>

              {/* Visual Tool Grid (Max stack 99, static 3D previews, minimal text) */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {filteredTools.map((tool) => {
                  const stack = townState.toolStacks[tool.id];
                  const ownedCount = stack?.count ?? 0;
                  const isBroken = ownedCount > 0 && stack ? stack.currentDurability <= 0 : false;
                  const canRepair = isRepairableTool(tool.id) && isBroken;
                  const isEquipped = equippedToolId === tool.id && ownedCount > 0;
                  const durPct =
                    ownedCount > 0 && stack
                      ? Math.max(
                          0,
                          Math.min(100, (stack.currentDurability / tool.maxDurability) * 100),
                        )
                      : 0;

                  return (
                    <div
                      key={tool.id}
                      onClick={() => {
                        if (ownedCount <= 0) return;
                        onEquipTool(isEquipped ? null : tool.id);
                      }}
                      className={`flex cursor-pointer flex-col items-center rounded-2xl border-2 p-2 text-center transition-all ${
                        isBroken
                          ? 'border-[#F59E0B] bg-[#FFF8EB]'
                          : isEquipped
                            ? 'border-[#469B6C] bg-[#E8F6EE] shadow-sm'
                            : ownedCount > 0
                              ? 'border-[#E6DAC6] bg-[#FAF4E8] hover:border-[#C99B62] active:scale-95'
                              : 'cursor-default border-[#EDE4D5] bg-[#F5EFE4] opacity-55'
                      }`}
                    >
                      <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFFDF7]">
                        <Item3DIcon itemId={tool.id} className="h-12 w-12" />
                        {ownedCount > 0 && (
                          <span className="absolute -bottom-1 -right-1 rounded-md bg-[#2D2620] px-1.5 py-0.5 text-[9.5px] font-extrabold tabular-nums text-white">
                            x{Math.min(MAX_TOOL_STACK, ownedCount)}
                          </span>
                        )}
                      </div>

                      <span className="mt-1.5 truncate max-w-full text-[11px] font-extrabold text-[#2D2620]">
                        {tool.shortName}
                      </span>

                      {canRepair && onRepairTool ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRepairTool(tool.id);
                          }}
                          className="mt-1 w-full rounded-lg bg-[#D97706] py-0.5 text-[9.5px] font-extrabold text-white active:scale-95"
                        >
                          Sửa • 1 Xu
                        </button>
                      ) : ownedCount > 0 && stack ? (
                        <div className="mt-1 w-full">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2D6C3]">
                            <div
                              className={`h-full rounded-full transition-all ${
                                durPct > 35 ? 'bg-[#469B6C]' : 'bg-[#E67E22]'
                              }`}
                              style={{ width: `${durPct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="mt-0.5 text-[9.5px] font-bold text-[#8C7B6B]">
                          Rèn tại Bruno
                        </span>
                      )}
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
