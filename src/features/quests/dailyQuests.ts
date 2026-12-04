export type DailyQuestKind =
  | 'catch_fish'
  | 'catch_bug'
  | 'mine_stone'
  | 'collect_fossil'
  | 'chop_wood'
  | 'forage_mushroom'
  | 'harvest_crop'
  | 'water_plot'
  | 'plant_crop'
  | 'cook_dish'
  | 'craft_or_process'
  | 'collect_livestock'
  | 'eat_food'
  | 'pet_care'
  | 'monki_order'
  | 'earn_xu';

export interface DailyQuestEntry {
  id: string;
  kind: DailyQuestKind;
  title: string;
  desc: string;
  target: number;
  progress: number;
  rewardXu: number;
  claimed: boolean;
}

export const DAILY_QUEST_COUNT = 6;
export const DAILY_QUEST_ALL_BONUS_XU = 75;

type QuestCategory = 'quarry' | 'critter' | 'valley' | 'town';

interface DailyQuestTemplate {
  kind: DailyQuestKind;
  category: QuestCategory;
  title: (target: number) => string;
  desc: string;
  targets: number[];
  rewardXu: number;
}

const DAILY_QUEST_TEMPLATES: DailyQuestTemplate[] = [
  {
    kind: 'mine_stone',
    category: 'quarry',
    title: (n) => `Cuốc ${n} viên Đá quanh đảo & hang`,
    desc: 'Dùng Cuốc Chim đập đá trên đảo hoặc bên trong hang động',
    targets: [5, 6, 8],
    rewardXu: 24,
  },
  {
    kind: 'collect_fossil',
    category: 'quarry',
    title: (n) => `Cuốc được ${n} Vỏ Ốc / Sò Hóa Thạch`,
    desc: 'Đào đá trong hang động để tìm Vỏ Ốc & Vỏ Sò Hóa Thạch',
    targets: [1, 2],
    rewardXu: 32,
  },
  {
    kind: 'catch_fish',
    category: 'critter',
    title: (n) => `Câu ${n} con cá quanh đảo`,
    desc: 'Câu bất kỳ loài cá nào ở suối, hồ hay hang động',
    targets: [4, 5, 6],
    rewardXu: 25,
  },
  {
    kind: 'catch_bug',
    category: 'critter',
    title: (n) => `Bắt ${n} côn trùng trên đảo`,
    desc: 'Dùng Vợt bắt bất kỳ bướm, bọ hay chuồn chuồn nào',
    targets: [4, 5, 6],
    rewardXu: 25,
  },
  {
    kind: 'chop_wood',
    category: 'critter',
    title: (n) => `Chặt cây thu ${n} Gỗ`,
    desc: 'Dùng Rìu chặt cây xanh quanh đảo dưới hoặc đảo lớn',
    targets: [5, 6, 8],
    rewardXu: 22,
  },
  {
    kind: 'forage_mushroom',
    category: 'critter',
    title: (n) => `Hái ${n} cây Nấm dại`,
    desc: 'Dùng Rìu thu hoạch nấm mọc quanh đảo và hang động',
    targets: [3, 4, 5],
    rewardXu: 22,
  },
  {
    kind: 'harvest_crop',
    category: 'valley',
    title: (n) => `Thu hoạch ${n} lần nông sản`,
    desc: 'Thu hoạch cây trồng hoặc hoa bất kỳ tại Thung Lũng',
    targets: [6, 8, 10],
    rewardXu: 25,
  },
  {
    kind: 'water_plot',
    category: 'valley',
    title: (n) => `Tưới nước ${n} ô đất`,
    desc: 'Cầm bình tưới bên giếng để tưới cho ruộng rau và hoa',
    targets: [6, 8, 10],
    rewardXu: 20,
  },
  {
    kind: 'plant_crop',
    category: 'valley',
    title: (n) => `Gieo hạt ${n} ô đất trồng`,
    desc: 'Gieo hạt giống rau củ hoặc hoa tại nông trại Thung Lũng',
    targets: [5, 6, 8],
    rewardXu: 20,
  },
  {
    kind: 'cook_dish',
    category: 'valley',
    title: (n) => `Nấu ${n} món ăn hoặc Súp Nấm`,
    desc: 'Nấu món tại Bếp Thung Lũng hoặc nấu Súp Nấm ở Lửa Trại',
    targets: [2, 3],
    rewardXu: 30,
  },
  {
    kind: 'collect_livestock',
    category: 'valley',
    title: (n) => `Thu hoạch ${n} sản phẩm chuồng trại`,
    desc: 'Vắt sữa bò, nhặt trứng gà, cắt lông cừu hoặc lấy mật ong',
    targets: [2, 3, 4],
    rewardXu: 26,
  },
  {
    kind: 'monki_order',
    category: 'town',
    title: (n) => `Giao ${n} đơn hàng cho Monki`,
    desc: 'Hoàn thành đơn hàng bất kỳ trên xe hàng gỗ của Monki',
    targets: [2, 3, 4],
    rewardXu: 35,
  },
  {
    kind: 'craft_or_process',
    category: 'town',
    title: (n) => `Chế biến hoặc Rèn ${n} lần`,
    desc: 'Rèn dụng cụ ở Bruno, xay cám hoặc làm đồ thủ công',
    targets: [2, 3],
    rewardXu: 25,
  },
  {
    kind: 'eat_food',
    category: 'town',
    title: (n) => `Ăn ${n} phần thức ăn`,
    desc: 'Ăn trái cây, món nấu bếp, súp lửa trại hay ghé quán Coco',
    targets: [2, 3],
    rewardXu: 20,
  },
  {
    kind: 'pet_care',
    category: 'town',
    title: (n) => `Cho pet ăn hoặc chăm thú cưng ${n} lần`,
    desc: 'Cho pet ăn Bánh Thưởng (1 Xu), cho sinh vật ăn Súp Nấm hoặc đùa cùng pet',
    targets: [2, 3],
    rewardXu: 22,
  },
  {
    kind: 'earn_xu',
    category: 'town',
    title: (n) => `Kiếm đủ ${n} Xu Mây hôm nay`,
    desc: 'Bán cá, bọ cho Jacob, nông sản đột biến hoặc giao đơn Monki',
    targets: [80, 100, 120],
    rewardXu: 30,
  },
];

export function getLocalDateKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function hashDateSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateDailyQuests(dateKey: string): DailyQuestEntry[] {
  let seed = hashDateSeed(`${dateKey}_v2`);
  const nextRand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Guarantee balanced variety across Quarry, Critter/Forage, Valley Farm, and Monki/Town
  const chosen: DailyQuestTemplate[] = [];
  const usedKinds = new Set<DailyQuestKind>();

  const pickOne = (list: DailyQuestTemplate[]) => {
    const shuffled = shuffle(list).find((t) => !usedKinds.has(t.kind));
    if (shuffled) {
      chosen.push(shuffled);
      usedKinds.add(shuffled.kind);
    }
  };

  // 1 Quarry quest (Cuốc đá or Cuốc vỏ sò hóa thạch), 1 Monki order, 1 Critter/Forage, 1 Valley farm
  pickOne(DAILY_QUEST_TEMPLATES.filter((t) => t.category === 'quarry'));
  pickOne(DAILY_QUEST_TEMPLATES.filter((t) => t.kind === 'monki_order'));
  pickOne(DAILY_QUEST_TEMPLATES.filter((t) => t.category === 'critter'));
  pickOne(DAILY_QUEST_TEMPLATES.filter((t) => t.category === 'valley'));

  // Fill remaining slots up to DAILY_QUEST_COUNT from all remaining diverse activities
  const remaining = shuffle(DAILY_QUEST_TEMPLATES.filter((t) => !usedKinds.has(t.kind)));
  for (const tpl of remaining) {
    if (chosen.length >= DAILY_QUEST_COUNT) break;
    chosen.push(tpl);
    usedKinds.add(tpl.kind);
  }

  return shuffle(chosen).map((tpl, idx) => {
    const target = tpl.targets[Math.floor(nextRand() * tpl.targets.length)];
    return {
      id: `dq_${dateKey}_${idx}_${tpl.kind}`,
      kind: tpl.kind,
      title: tpl.title(target),
      desc: tpl.desc,
      target,
      progress: 0,
      rewardXu: tpl.rewardXu,
      claimed: false,
    };
  });
}

export interface DailyQuestStateSlice {
  dailyQuestDate: string;
  dailyQuests: DailyQuestEntry[];
  dailyQuestBonusClaimed: boolean;
}

export function ensureDailyQuestState<T extends DailyQuestStateSlice>(
  state: T,
  now = Date.now(),
): T {
  const today = getLocalDateKey(now);
  if (
    state.dailyQuestDate === today &&
    Array.isArray(state.dailyQuests) &&
    state.dailyQuests.length === DAILY_QUEST_COUNT
  ) {
    return state;
  }
  return {
    ...state,
    dailyQuestDate: today,
    dailyQuests: generateDailyQuests(today),
    dailyQuestBonusClaimed: false,
  };
}

export function applyDailyQuestProgress<T extends DailyQuestStateSlice>(
  state: T,
  kind: DailyQuestKind,
  amount = 1,
  now = Date.now(),
): T {
  if (amount <= 0) return state;
  const base = ensureDailyQuestState(state, now);
  let changed = base !== state;
  const nextQuests = base.dailyQuests.map((q) => {
    if (q.kind !== kind || q.progress >= q.target) return q;
    changed = true;
    return {
      ...q,
      progress: Math.min(q.target, q.progress + amount),
    };
  });
  if (!changed) return state;
  return {
    ...base,
    dailyQuests: nextQuests,
  };
}
