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
];

export function getBugDef(bugId: string): BugDef {
  return BUG_CATALOG.find((b) => b.id === bugId) ?? BUG_CATALOG[0];
}

export function pickBugForBehavior(behavior: BugBehavior): BugDef {
  const matching = BUG_CATALOG.filter((b) => b.behavior === behavior);
  const rarePool = matching.filter((b) => b.rarity === 'rare');
  const commonPool = matching.filter((b) => b.rarity === 'common');

  // Keep rare spawn frequency conservative (~11%) to avoid inflation
  if (rarePool.length > 0 && Math.random() < 0.11) {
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
  return matching[0] ?? BUG_CATALOG[0];
}

export function rollBugWeight(def: BugDef): number {
  const raw =
    def.minWeightKg + Math.random() * (def.maxWeightKg - def.minWeightKg);
  return Math.round(raw * 100) / 100;
}
