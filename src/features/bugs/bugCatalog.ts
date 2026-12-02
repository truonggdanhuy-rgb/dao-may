export type BugRarity = 'common' | 'rare';

export type BugBehavior = 'fly' | 'perch_tree' | 'perch_rock' | 'hop_frog';

export type BugBodyKind =
  | 'butterfly'
  | 'dragonfly'
  | 'ladybug'
  | 'beetle'
  | 'stag'
  | 'cicada'
  | 'firefly'
  | 'frog';

export interface BugDef {
  id: string;
  name: string;
  rarity: BugRarity;
  habitat?: 'outdoor' | 'cave';
  locationHint?: string;
  glowColor?: string;
  behavior: BugBehavior;
  bodyKind: BugBodyKind;
  minWeightKg: number;
  maxWeightKg: number;
  rareWeight?: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  scale: number;
  desc: string;
}

export const BUG_CATALOG: BugDef[] = [
  {
    id: 'bug_ladybug',
    name: 'Bọ Rùa Chấm Bi',
    rarity: 'common',
    locationHint: 'Khóm hoa & thảm cỏ Đảo Mây',
    behavior: 'fly',
    bodyKind: 'ladybug',
    minWeightKg: 0.02,
    maxWeightKg: 0.06,
    primaryColor: '#EF4444',
    secondaryColor: '#1E293B',
    accentColor: '#FCA5A5',
    scale: 1.0,
    desc: 'Chú bọ rùa đỏ tươi chấm đen thích đậu và bay quanh khóm hoa.',
  },
  {
    id: 'bug_yellow_butterfly',
    name: 'Bướm Vàng Hoa Cải',
    rarity: 'common',
    locationHint: 'Khóm hoa & thảm cỏ Đảo Mây',
    behavior: 'fly',
    bodyKind: 'butterfly',
    minWeightKg: 0.03,
    maxWeightKg: 0.08,
    primaryColor: '#FACC15',
    secondaryColor: '#FEF08A',
    accentColor: '#78350F',
    scale: 1.05,
    desc: 'Đôi cánh vàng rực rỡ lượn chầm chậm giữa thảm cỏ hoa.',
  },
  {
    id: 'bug_sky_butterfly',
    name: 'Bướm Xanh Bầu Trời',
    rarity: 'common',
    locationHint: 'Bụi hoa & đồng cỏ Đảo Mây',
    behavior: 'fly',
    bodyKind: 'butterfly',
    minWeightKg: 0.03,
    maxWeightKg: 0.09,
    primaryColor: '#38BDF8',
    secondaryColor: '#E0F2FE',
    accentColor: '#1E3A8A',
    scale: 1.08,
    desc: 'Bướm xanh biếc phản chiếu sắc trời Đảo Mây trong veo.',
  },
  {
    id: 'bug_red_dragonfly',
    name: 'Chuồn Chuồn Ớt',
    rarity: 'common',
    locationHint: 'Bụi cây & đồng cỏ Đảo Mây',
    behavior: 'fly',
    bodyKind: 'dragonfly',
    minWeightKg: 0.04,
    maxWeightKg: 0.12,
    primaryColor: '#EF4444',
    secondaryColor: '#FFF7ED',
    accentColor: '#991B1B',
    scale: 1.05,
    desc: 'Thân đỏ rực lượn lờ nhẹ nhàng trên những bụi cây đầy nắng.',
  },
  {
    id: 'bug_jade_dragonfly',
    name: 'Chuồn Chuồn Ngọc',
    rarity: 'common',
    locationHint: 'Khóm hoa gần suối Đảo Mây',
    behavior: 'fly',
    bodyKind: 'dragonfly',
    minWeightKg: 0.05,
    maxWeightKg: 0.14,
    primaryColor: '#10B981',
    secondaryColor: '#ECFDF5',
    accentColor: '#065F46',
    scale: 1.08,
    desc: 'Đôi cánh mỏng ánh ngọc bay là là quanh bờ hoa.',
  },
  {
    id: 'bug_mist_firefly',
    name: 'Đom Đóm Sương Mai',
    rarity: 'common',
    locationHint: 'Bụi hoa & thảm cỏ Đảo Mây',
    behavior: 'fly',
    bodyKind: 'firefly',
    minWeightKg: 0.02,
    maxWeightKg: 0.07,
    primaryColor: '#334155',
    secondaryColor: '#FEF08A',
    accentColor: '#F59E0B',
    scale: 1.0,
    desc: 'Chiếc đuôi phát ánh vàng dịu ấm áp giữa khóm cỏ mềm.',
  },
  {
    id: 'bug_brown_dung',
    name: 'Bọ Hung Nâu',
    rarity: 'common',
    locationHint: 'Các tảng đá trên Đảo Mây',
    behavior: 'perch_rock',
    bodyKind: 'beetle',
    minWeightKg: 0.09,
    maxWeightKg: 0.24,
    primaryColor: '#7C4A2D',
    secondaryColor: '#4A2B18',
    accentColor: '#D9A066',
    scale: 1.05,
    desc: 'Chú bọ vỏ bóng chắc khỏe hay bám phơi nắng trên các tảng đá.',
  },
  {
    id: 'bug_rhino_beetle',
    name: 'Bọ Cánh Cứng Sừng Ngắn',
    rarity: 'common',
    locationHint: 'Thân cây táo & mọng Đảo Mây',
    behavior: 'perch_tree',
    bodyKind: 'beetle',
    minWeightKg: 0.11,
    maxWeightKg: 0.31,
    primaryColor: '#5B3A29',
    secondaryColor: '#291A12',
    accentColor: '#C2814B',
    scale: 1.12,
    desc: 'Thích bám chặt vào thân cây táo, cây mọng để hút nhựa ngọt.',
  },
  {
    id: 'bug_summer_cicada',
    name: 'Ve Sầu Mùa Hạ',
    rarity: 'common',
    locationHint: 'Thân cây xanh trên Đảo Mây',
    behavior: 'perch_tree',
    bodyKind: 'cicada',
    minWeightKg: 0.06,
    maxWeightKg: 0.17,
    primaryColor: '#4D7C0F',
    secondaryColor: '#ECFCCB',
    accentColor: '#365314',
    scale: 1.06,
    desc: 'Chú ve xanh đậu trên thân gỗ râm mát, rất dễ giật mình khi chạy gần.',
  },
  {
    id: 'bug_stream_frog',
    name: 'Ếch Xanh Bờ Suối',
    rarity: 'common',
    locationHint: 'Bờ suối trên Đảo Mây',
    behavior: 'hop_frog',
    bodyKind: 'frog',
    minWeightKg: 0.24,
    maxWeightKg: 0.68,
    primaryColor: '#4ADE80',
    secondaryColor: '#DCFCE7',
    accentColor: '#15803D',
    scale: 1.0,
    desc: 'Chú ếch xanh tròn trĩnh nhảy tanh tách quanh bờ suối và bụi cỏ.',
  },
  {
    id: 'bug_sakura_butterfly',
    name: 'Bướm Hoa Anh Đào',
    rarity: 'rare',
    locationHint: 'Bụi hoa Đảo Mây (hiếm)',
    behavior: 'fly',
    bodyKind: 'butterfly',
    minWeightKg: 0.05,
    maxWeightKg: 0.12,
    rareWeight: 32,
    primaryColor: '#F472B6',
    secondaryColor: '#FFF1F2',
    accentColor: '#BE185D',
    scale: 1.16,
    desc: 'Loài bướm quý mang sắc hồng anh đào dịu dàng, rất nhát người.',
  },
  {
    id: 'bug_jewel_beetle',
    name: 'Bọ Cánh Cứng Ánh Ngọc',
    rarity: 'rare',
    locationHint: 'Thân cổ thụ Đảo Mây (hiếm)',
    behavior: 'perch_tree',
    bodyKind: 'beetle',
    minWeightKg: 0.14,
    maxWeightKg: 0.36,
    rareWeight: 28,
    primaryColor: '#0EA5E9',
    secondaryColor: '#34D399',
    accentColor: '#FDE047',
    scale: 1.14,
    desc: 'Lớp vỏ xanh ngọc lục bảo lấp lánh như viên đá quý trên thân cây.',
  },
  {
    id: 'bug_golden_stag',
    name: 'Kẹp Kìm Hoàng Kim',
    rarity: 'rare',
    locationHint: 'Thân cổ thụ tầng cao Đảo Mây (hiếm)',
    behavior: 'perch_tree',
    bodyKind: 'stag',
    minWeightKg: 0.18,
    maxWeightKg: 0.48,
    rareWeight: 22,
    primaryColor: '#EAB308',
    secondaryColor: '#854D0E',
    accentColor: '#FEF08A',
    scale: 1.18,
    desc: 'Chiến binh cánh cứng cặp sừng vàng óng cực kỳ quý hiếm.',
  },
  {
    id: 'bug_golden_frog',
    name: 'Ếch Vàng Hoàng Gia',
    rarity: 'rare',
    locationHint: 'Bờ suối gần khóm hoa Đảo Mây (hiếm)',
    behavior: 'hop_frog',
    bodyKind: 'frog',
    minWeightKg: 0.36,
    maxWeightKg: 0.92,
    rareWeight: 18,
    primaryColor: '#FBBF24',
    secondaryColor: '#FEF9C3',
    accentColor: '#D97706',
    scale: 1.08,
    desc: 'Chú ếch vàng may mắn hiếm gặp quanh các lùm hoa gần suối.',
  },
  {
    id: 'bug_cave_firefly',
    name: 'Đom Đóm Hầm Đá',
    rarity: 'common',
    habitat: 'cave',
    locationHint: 'Bụi hoa & thảm nấm trong Hang Động',
    glowColor: '#38BDF8',
    behavior: 'fly',
    bodyKind: 'firefly',
    minWeightKg: 0.03,
    maxWeightKg: 0.08,
    primaryColor: '#1E293B',
    secondaryColor: '#7DD3FC',
    accentColor: '#0284C7',
    scale: 1.08,
    desc: 'Loài đom đóm phát sáng xanh lam bồng bềnh quanh các bụi hoa và khóm nấm hang động.',
  },
  {
    id: 'bug_cave_glow_moth',
    name: 'Bướm Đêm Huỳnh Quang',
    rarity: 'common',
    habitat: 'cave',
    locationHint: 'Bụi hoa & cây xúc tu trong Hang Động',
    glowColor: '#C084FC',
    behavior: 'fly',
    bodyKind: 'butterfly',
    minWeightKg: 0.04,
    maxWeightKg: 0.11,
    primaryColor: '#A855F7',
    secondaryColor: '#F3E8FF',
    accentColor: '#6B21A8',
    scale: 1.12,
    desc: 'Đôi cánh tím phát quang dịu mắt nhẹ nhàng lượn quanh những bụi hoa hang động.',
  },
  {
    id: 'bug_cave_fairy_butterfly',
    name: 'Bướm Tiên Hoa Hang',
    rarity: 'common',
    habitat: 'cave',
    locationHint: 'Bụi hoa chi tiết trong Hang Động',
    glowColor: '#5EEAD4',
    behavior: 'fly',
    bodyKind: 'butterfly',
    minWeightKg: 0.04,
    maxWeightKg: 0.1,
    primaryColor: '#2DD4BF',
    secondaryColor: '#ECFEFF',
    accentColor: '#0F766E',
    scale: 1.14,
    desc: 'Chú bướm tiên cánh ngọc lam nhẹ nhàng bay lượn quanh các bụi hoa rực rỡ dưới hang.',
  },
  {
    id: 'bug_cave_moss_ladybug',
    name: 'Bọ Rùa Hoa Sương',
    rarity: 'rare',
    habitat: 'cave',
    locationHint: 'Bụi hoa & cây xúc tu Hang Động (hiếm)',
    glowColor: '#F9A8D4',
    behavior: 'fly',
    bodyKind: 'ladybug',
    minWeightKg: 0.03,
    maxWeightKg: 0.08,
    rareWeight: 26,
    primaryColor: '#F472B6',
    secondaryColor: '#312E81',
    accentColor: '#FDF2F8',
    scale: 1.08,
    desc: 'Chú bọ rùa cánh hồng phấn chấm sáng quý hiếm chỉ tìm thấy ở các bụi hoa trong hang.',
  },
  {
    id: 'bug_cave_crystal_beetle',
    name: 'Bọ Tinh Thể Lục Bảo',
    rarity: 'common',
    habitat: 'cave',
    locationHint: 'Các khối đá quặng trong Hang Động',
    glowColor: '#34D399',
    behavior: 'perch_rock',
    bodyKind: 'beetle',
    minWeightKg: 0.12,
    maxWeightKg: 0.28,
    primaryColor: '#10B981',
    secondaryColor: '#064E3B',
    accentColor: '#6EE7B7',
    scale: 1.1,
    desc: 'Vỏ bọ lấp lánh ánh lục bảo bám chặt bên các khối quặng đá trong hang.',
  },
  {
    id: 'bug_cave_star_stag',
    name: 'Kẹp Kìm Ánh Trăng',
    rarity: 'rare',
    habitat: 'cave',
    locationHint: 'Các khối đá quặng Hang Động (hiếm)',
    glowColor: '#FDE047',
    behavior: 'perch_rock',
    bodyKind: 'stag',
    minWeightKg: 0.16,
    maxWeightKg: 0.42,
    rareWeight: 26,
    primaryColor: '#FACC15',
    secondaryColor: '#713F12',
    accentColor: '#FEF9C3',
    scale: 1.16,
    desc: 'Kẹp kìm hang động quý hiếm, cặp sừng tỏa ánh vàng dịu trong bóng tối.',
  },
];

export function getBugDef(bugId: string): BugDef {
  return BUG_CATALOG.find((b) => b.id === bugId) ?? BUG_CATALOG[0];
}

export function pickBugForBehavior(
  behavior: BugBehavior,
  habitat: 'outdoor' | 'cave' = 'outdoor',
): BugDef {
  const pool = BUG_CATALOG.filter((b) =>
    habitat === 'cave' ? b.habitat === 'cave' : b.habitat !== 'cave',
  );
  const matching = pool.filter((b) => b.behavior === behavior);
  const candPool = matching.length > 0 ? matching : pool;
  const rarePool = candPool.filter((b) => b.rarity === 'rare');
  const commonPool = candPool.filter((b) => b.rarity === 'common');

  // Keep rare spawn frequency conservative (~11% outdoor, ~18% cave)
  if (rarePool.length > 0 && Math.random() < (habitat === 'cave' ? 0.18 : 0.11)) {
    const totalW = rarePool.reduce((s, b) => s + (b.rareWeight ?? 10), 0);
    let r = Math.random() * totalW;
    for (const cand of rarePool) {
      r -= cand.rareWeight ?? 10;
      if (r <= 0) return cand;
    }
    return rarePool[rarePool.length - 1];
  }

  if (commonPool.length > 0) {
    return commonPool[Math.floor(Math.random() * commonPool.length)];
  }
  return candPool[0] ?? BUG_CATALOG[0];
}

export function rollBugWeight(def: BugDef): number {
  const raw =
    def.minWeightKg + Math.random() * (def.maxWeightKg - def.minWeightKg);
  return Math.round(raw * 100) / 100;
}

const BUG_XU_RANGES: Record<string, [number, number]> = {
  bug_ladybug: [5, 9],
  bug_yellow_butterfly: [5, 9],
  bug_sky_butterfly: [6, 10],
  bug_mist_firefly: [6, 10],
  bug_red_dragonfly: [7, 12],
  bug_jade_dragonfly: [8, 13],
  bug_summer_cicada: [7, 12],
  bug_brown_dung: [9, 14],
  bug_rhino_beetle: [10, 15],
  bug_stream_frog: [10, 16],
  bug_sakura_butterfly: [28, 42],
  bug_jewel_beetle: [38, 56],
  bug_golden_stag: [50, 74],
  bug_golden_frog: [62, 90],
  bug_cave_firefly: [12, 18],
  bug_cave_glow_moth: [13, 19],
  bug_cave_fairy_butterfly: [13, 20],
  bug_cave_crystal_beetle: [15, 22],
  bug_cave_moss_ladybug: [42, 60],
  bug_cave_star_stag: [58, 84],
};

export function computeBugXuValue(def: BugDef, weightKg: number): number {
  const span = def.maxWeightKg - def.minWeightKg;
  const ratio =
    span > 0
      ? Math.max(0, Math.min(1, (weightKg - def.minWeightKg) / span))
      : 0.5;
  const range =
    BUG_XU_RANGES[def.id] ??
    (def.rarity === 'rare'
      ? def.habitat === 'cave'
        ? [42, 76]
        : [34, 65]
      : def.habitat === 'cave'
        ? [12, 20]
        : [6, 12]);
  return Math.round(range[0] + ratio * (range[1] - range[0]));
}
