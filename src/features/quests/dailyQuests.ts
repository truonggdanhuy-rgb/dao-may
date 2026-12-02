export type DailyQuestKind =
  | 'catch_fish'
  | 'catch_bug'
  | 'harvest_crop'
  | 'water_plot'
  | 'cook_dish'
  | 'craft_or_process'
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

export const DAILY_QUEST_ALL_BONUS_XU = 65;

interface DailyQuestTemplate {
  kind: DailyQuestKind;
  title: (target: number) => string;
  desc: string;
  targets: number[];
  rewardXu: number;
}

const DAILY_QUEST_TEMPLATES: DailyQuestTemplate[] = [
  {
    kind: 'catch_fish',
    title: (n) => `Câu ${n} con cá quanh đảo`,
    desc: 'Câu bất kỳ loài cá nào ở suối, hồ hay hang động',
    targets: [4, 5, 6],
    rewardXu: 25,
  },
  {
    kind: 'catch_bug',
    title: (n) => `Bắt ${n} côn trùng trên đảo`,
    desc: 'Dùng Vợt bắt bất kỳ bướm, bọ hay chuồn chuồn nào',
    targets: [4, 5, 6],
    rewardXu: 25,
  },
  {
    kind: 'harvest_crop',
    title: (n) => `Thu hoạch ${n} lần nông sản`,
    desc: 'Thu hoạch cây trồng hoặc hoa bất kỳ tại Thung Lũng',
    targets: [6, 8, 10],
    rewardXu: 25,
  },
  {
    kind: 'water_plot',
    title: (n) => `Tưới nước ${n} ô đất`,
    desc: 'Cầm bình tưới bên giếng để tưới cho ruộng rau và hoa',
    targets: [6, 8, 10],
    rewardXu: 20,
  },
  {
    kind: 'cook_dish',
    title: (n) => `Nấu ${n} món ăn tại Bếp`,
    desc: 'Nấu bất kỳ món bánh, súp hay đồ tráng miệng nào ở Thung Lũng',
    targets: [2, 3],
    rewardXu: 30,
  },
  {
    kind: 'craft_or_process',
    title: (n) => `Chế biến hoặc Rèn ${n} lần`,
    desc: 'Rèn dụng cụ ở Bruno, xay cám hoặc làm đồ thủ công',
    targets: [2, 3],
    rewardXu: 25,
  },
  {
    kind: 'eat_food',
    title: (n) => `Ăn ${n} phần thức ăn`,
    desc: 'Ăn trái cây, món nấu bếp, súp lửa trại hay ghé quán Coco',
    targets: [2, 3],
    rewardXu: 20,
  },
  {
    kind: 'pet_care',
    title: (n) => `Chơi & chăm thú cưng ${n} lần`,
    desc: 'Đùa với pet, cho ăn Bánh Thưởng hoặc vuốt ve ở tiệm Ollie',
    targets: [2, 3],
    rewardXu: 22,
  },
  {
    kind: 'monki_order',
    title: (n) => `Giao ${n} đơn hàng cho Monki`,
    desc: 'Hoàn thành đơn hàng bất kỳ trên xe hàng gỗ của Monki',
    targets: [2, 3, 4],
    rewardXu: 35,
  },
  {
    kind: 'earn_xu',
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
  let seed = hashDateSeed(dateKey);
  const nextRand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Pick 5 varied daily activities deterministically per day
  const pool = [...DAILY_QUEST_TEMPLATES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, 5).map((tpl, idx) => {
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
    state.dailyQuests.length === 5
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
