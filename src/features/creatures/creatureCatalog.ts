import { MountOption } from '../../types/character';

export type CreatureStageIndex = 0 | 1 | 2 | 3;

export interface CreatureStageDef {
  stage: CreatureStageIndex;
  shortLabel: string;
  name: string;
  role: 'pet' | 'mount';
  roleLabel: string;
  accentColor: string;
  desc: string;
}

export interface CreatureEggDef {
  id: string;
  season: number;
  seasonLabel: string;
  eggName: string;
  creatureName: string;
  mountId: MountOption;
  accentColor: string;
  badgeColor: string;
  desc: string;
  stages: [
    CreatureStageDef,
    CreatureStageDef,
    CreatureStageDef,
    CreatureStageDef,
  ];
}

export interface OwnedEggProgress {
  season: number;
  unlockedMaxStage: CreatureStageIndex;
  growthXp: number;
  hunger: number; // 0..100 (Độ No)
  happiness: number; // 0..100 (Vui vẻ)
  lastUpdatedAt: number;
  purchasedAt: number;
}

/**
 * Giá chuẩn dùng chung cho mọi Trứng Sinh Vật (cả hiện tại & các mùa sau).
 * Cân bằng đủ 5 kinh tế: 150 Xu, 10 Gỗ, 10 Đá, 3 Vỏ Ốc HT, 3 Vỏ Sò HT (dễ kiếm trong ngày).
 */
export const EGG_STANDARD_COST = {
  xuMay: 150,
  materials: [
    { itemId: 'mat_wood', label: 'Gỗ', qty: 10 },
    { itemId: 'mat_stone', label: 'Đá', qty: 10 },
    { itemId: 'mat_fossil_shell', label: 'Vỏ Ốc HT', qty: 3 },
    { itemId: 'mat_fossil_clam', label: 'Vỏ Sò HT', qty: 3 },
  ] as const,
} as const;

/**
 * Vật phẩm thuộc danh mục "Thuốc đảo mây" bán tại Tiệm Tạp Hóa Pip.
 */
export const EGG_ELIXIR_ITEM = {
  id: 'item_egg_elixir',
  name: 'Dung dịch Trứng sinh vật',
  priceXu: 140,
  growthBoostPct: 25,
  desc: 'Tinh chất Đảo Mây cô đặc giúp sinh vật tăng ngay +25% tiến độ cấp hiện tại (bỏ qua trạng thái no/vui), rút ngắn đáng kể thời gian lên Cấp 2 & Cấp 3.',
} as const;

/**
 * Ngưỡng chống spam & tốc độ phát triển thư giãn:
 * - Được cho ăn / chơi đùa khi Độ No hoặc Vui vẻ <= 85%
 * - Trứng -> Cấp 1: NHANH (50 XP)
 * - Cấp 1 -> Cấp 2: VỪA PHẢI (130 XP -> tổng 180)
 * - Cấp 2 -> Cấp 3: ĐỦ CHIỀU SÂU NHƯNG KHÔNG CÀY CỰC (300 XP -> tổng 480)
 * - Tốc độ tụt đói/vui giảm mạnh (~30 phút mới tụt hết) để người chơi không bị áp lực
 */
export const CREATURE_CARE_MAX_THRESHOLD = 85;
export const CREATURE_STAGE_THRESHOLDS: readonly [number, number, number, number] = [
  0,
  50,
  180,
  480,
];
export const CREATURE_HUNGER_DECAY_PER_SEC = 100 / 1800; // ~25% sau mỗi ~7.5 phút
export const CREATURE_HAPPINESS_DECAY_PER_SEC = 100 / 1500; // ~25% sau mỗi ~6.25 phút

export function getStageFromGrowthXp(xp: number): CreatureStageIndex {
  if (xp >= CREATURE_STAGE_THRESHOLDS[3]) return 3;
  if (xp >= CREATURE_STAGE_THRESHOLDS[2]) return 2;
  if (xp >= CREATURE_STAGE_THRESHOLDS[1]) return 1;
  return 0;
}

export function createInitialOwnedEggProgress(
  season: number,
  now = Date.now(),
): OwnedEggProgress {
  return {
    season,
    unlockedMaxStage: 0,
    growthXp: 0,
    hunger: 55,
    happiness: 55,
    lastUpdatedAt: now,
    purchasedAt: now,
  };
}

export function syncCreatureProgress(
  entry: OwnedEggProgress,
  now = Date.now(),
): OwnedEggProgress {
  const safeNow = Math.max(entry.lastUpdatedAt || now, now);
  const dtSec = Math.max(0, (safeNow - (entry.lastUpdatedAt || safeNow)) / 1000);
  const clampedXp = Math.max(
    0,
    Math.min(CREATURE_STAGE_THRESHOLDS[3], entry.growthXp ?? 0),
  );
  const derivedStage = getStageFromGrowthXp(clampedXp);
  const nextHunger = Math.max(
    0,
    Math.min(100, (entry.hunger ?? 55) - dtSec * CREATURE_HUNGER_DECAY_PER_SEC),
  );
  const nextHappiness = Math.max(
    0,
    Math.min(100, (entry.happiness ?? 55) - dtSec * CREATURE_HAPPINESS_DECAY_PER_SEC),
  );

  return {
    ...entry,
    unlockedMaxStage: Math.max(entry.unlockedMaxStage, derivedStage) as CreatureStageIndex,
    growthXp: clampedXp,
    hunger: nextHunger,
    happiness: nextHappiness,
    lastUpdatedAt: safeNow,
  };
}

/**
 * Quy đổi tổng XP (0..760) sang % vị trí trên thanh cấp 3 rạch đứt:
 * - Đoạn 1 (0% -> 33.33%): Trứng -> Cấp 1 (0..60 XP)
 * - Đoạn 2 (33.33% -> 66.67%): Cấp 1 -> Cấp 2 (60..260 XP)
 * - Đoạn 3 (66.67% -> 100%): Cấp 2 -> Cấp 3 (260..760 XP)
 */
export function getCreatureVisualBarPct(growthXp: number): number {
  const xp = Math.max(0, Math.min(CREATURE_STAGE_THRESHOLDS[3], growthXp));
  const [t0, t1, t2, t3] = CREATURE_STAGE_THRESHOLDS;
  if (xp <= t1) {
    return ((xp - t0) / (t1 - t0)) * 33.3333;
  }
  if (xp <= t2) {
    return 33.3333 + ((xp - t1) / (t2 - t1)) * 33.3333;
  }
  return 66.6666 + ((xp - t2) / (t3 - t2)) * 33.3334;
}

export function getStageSpanXp(stage: CreatureStageIndex): number {
  if (stage === 0) return CREATURE_STAGE_THRESHOLDS[1] - CREATURE_STAGE_THRESHOLDS[0];
  if (stage === 1) return CREATURE_STAGE_THRESHOLDS[2] - CREATURE_STAGE_THRESHOLDS[1];
  if (stage === 2) return CREATURE_STAGE_THRESHOLDS[3] - CREATURE_STAGE_THRESHOLDS[2];
  return 0;
}

export interface CreatureCareResult {
  ok: boolean;
  reason?: string;
  nextEntry: OwnedEggProgress;
  xpAdded: number;
  evolvedToStage: CreatureStageIndex | null;
}

export function applyCreatureFeed(
  rawEntry: OwnedEggProgress,
  soupPetBonus: number,
  now = Date.now(),
): CreatureCareResult {
  const synced = syncCreatureProgress(rawEntry, now);
  if (synced.hunger > CREATURE_CARE_MAX_THRESHOLD) {
    return {
      ok: false,
      reason: `Bé vẫn đang no (${Math.round(synced.hunger)}%)! Chờ Độ No xuống ≤ ${CREATURE_CARE_MAX_THRESHOLD}% mới cho ăn tiếp để tránh spam.`,
      nextEntry: synced,
      xpAdded: 0,
      evolvedToStage: null,
    };
  }
  const hungerRestore = Math.min(50, 36 + soupPetBonus * 1.5);
  const xpGain = synced.unlockedMaxStage >= 3 ? 0 : 22 + Math.round(soupPetBonus * 1.2);
  const nextXp = Math.min(CREATURE_STAGE_THRESHOLDS[3], synced.growthXp + xpGain);
  const nextStage = getStageFromGrowthXp(nextXp);
  const evolved = nextStage > synced.unlockedMaxStage ? nextStage : null;

  return {
    ok: true,
    nextEntry: {
      ...synced,
      hunger: Math.min(100, synced.hunger + hungerRestore),
      happiness: Math.min(100, synced.happiness + 8),
      growthXp: nextXp,
      unlockedMaxStage: Math.max(synced.unlockedMaxStage, nextStage) as CreatureStageIndex,
      lastUpdatedAt: now,
    },
    xpAdded: xpGain,
    evolvedToStage: evolved,
  };
}

export function applyCreaturePlay(
  rawEntry: OwnedEggProgress,
  now = Date.now(),
): CreatureCareResult {
  const synced = syncCreatureProgress(rawEntry, now);
  if (synced.happiness > CREATURE_CARE_MAX_THRESHOLD) {
    return {
      ok: false,
      reason: `Bé đang rất vui (${Math.round(synced.happiness)}%)! Chờ Vui vẻ xuống ≤ ${CREATURE_CARE_MAX_THRESHOLD}% rồi chơi đùa tiếp nhé.`,
      nextEntry: synced,
      xpAdded: 0,
      evolvedToStage: null,
    };
  }
  const xpGain = synced.unlockedMaxStage >= 3 ? 0 : 16;
  const nextXp = Math.min(CREATURE_STAGE_THRESHOLDS[3], synced.growthXp + xpGain);
  const nextStage = getStageFromGrowthXp(nextXp);
  const evolved = nextStage > synced.unlockedMaxStage ? nextStage : null;

  return {
    ok: true,
    nextEntry: {
      ...synced,
      happiness: Math.min(100, synced.happiness + 30),
      hunger: Math.max(0, synced.hunger - 6),
      growthXp: nextXp,
      unlockedMaxStage: Math.max(synced.unlockedMaxStage, nextStage) as CreatureStageIndex,
      lastUpdatedAt: now,
    },
    xpAdded: xpGain,
    evolvedToStage: evolved,
  };
}

export function applyCreatureElixir(
  rawEntry: OwnedEggProgress,
  now = Date.now(),
): CreatureCareResult {
  const synced = syncCreatureProgress(rawEntry, now);
  if (synced.unlockedMaxStage >= 3) {
    return {
      ok: false,
      reason: 'Sinh vật đã đạt cấp tối đa (Cấp 3)! Không cần dùng thêm Dung dịch.',
      nextEntry: synced,
      xpAdded: 0,
      evolvedToStage: null,
    };
  }
  const curStage = synced.unlockedMaxStage;
  const span = getStageSpanXp(curStage);
  const xpGain = Math.max(15, Math.round((span * EGG_ELIXIR_ITEM.growthBoostPct) / 100));
  const nextXp = Math.min(CREATURE_STAGE_THRESHOLDS[3], synced.growthXp + xpGain);
  const nextStage = getStageFromGrowthXp(nextXp);
  const evolved = nextStage > synced.unlockedMaxStage ? nextStage : null;

  return {
    ok: true,
    nextEntry: {
      ...synced,
      growthXp: nextXp,
      unlockedMaxStage: Math.max(synced.unlockedMaxStage, nextStage) as CreatureStageIndex,
      lastUpdatedAt: now,
    },
    xpAdded: xpGain,
    evolvedToStage: evolved,
  };
}

export const CREATURE_CATALOG: CreatureEggDef[] = [
  {
    id: 'egg_dragon_poke',
    season: 1,
    seasonLabel: 'Mùa 1',
    eggName: 'Trứng Rồng Poke',
    creatureName: 'Rồng Poke',
    mountId: 'dragon-poke',
    accentColor: '#EA580C',
    badgeColor: '#FB923C',
    desc: 'Quả trứng hỏa long rực rỡ đầu tiên của Đảo Mây. Có 4 trạng thái: Trứng, Cấp 1, Cấp 2 (Pet song song chỉ ăn Súp Nấm) và Cấp 3 (Thú cưỡi bay tự do).',
    stages: [
      {
        stage: 0,
        shortLabel: 'Trứng',
        name: 'Trứng Rồng Poke',
        role: 'pet',
        roleLabel: 'Pet đi theo',
        accentColor: '#F97316',
        desc: 'Quả trứng vảy cam rực ấm áp. Khi trang bị sẽ lăn nhún đi song song cùng Pet thường của bạn và chỉ ăn Súp Nấm.',
      },
      {
        stage: 1,
        shortLabel: 'Cấp 1',
        name: 'Rồng Lửa Nhỏ',
        role: 'pet',
        roleLabel: 'Pet đi theo',
        accentColor: '#FB923C',
        desc: 'Chú rồng con màu cam đào mắt ngọc lanh lợi, đuôi mang đốm lửa nhỏ luôn lon ton đi song song bên bạn.',
      },
      {
        stage: 2,
        shortLabel: 'Cấp 2',
        name: 'Rồng Sừng Đỏ',
        role: 'pet',
        roleLabel: 'Pet đi theo',
        accentColor: '#EF4444',
        desc: 'Rồng thiếu niên đỏ rực với sừng nhọn phía sau đầu, móng vuốt sắc và ngọn lửa đuôi bùng cháy.',
      },
      {
        stage: 3,
        shortLabel: 'Cấp 3',
        name: 'Hỏa Long Cánh Xanh',
        role: 'mount',
        roleLabel: 'Thú cưỡi bay',
        accentColor: '#0D9488',
        desc: 'Rồng trưởng thành to lớn sải cánh xanh ngọc oai phong! Bạn leo lên lưng, nghiêng người vịn cổ rồng và bay cao thấp tự do bằng joystick.',
      },
    ],
  },
];

export function getCreatureDef(id: string): CreatureEggDef | undefined {
  return CREATURE_CATALOG.find((c) => c.id === id);
}

export function getCreatureStageDef(
  id: string,
  stage: CreatureStageIndex,
): CreatureStageDef {
  const def = getCreatureDef(id) ?? CREATURE_CATALOG[0];
  return def.stages[stage] ?? def.stages[0];
}
