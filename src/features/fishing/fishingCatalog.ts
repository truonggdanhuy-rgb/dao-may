export type FishRarity = 'common' | 'rare';

export type FishBodyKind =
  | 'carp'
  | 'goldfish'
  | 'clownfish'
  | 'puffer'
  | 'koi'
  | 'catfish'
  | 'moonfish'
  | 'crab'
  | 'shrimp'
  | 'squid'
  | 'cuttlefish'
  | 'jellyfish'
  | 'octopus'
  | 'dolphin';

export type CatchCarryMode = 'hand' | 'hug';

export type RodSkinId = 'wood';
export type BobberSkinId = 'wood_classic';
export type BugNetSkinId = 'wood';

export interface FishDef {
  id: string;
  name: string;
  rarity: FishRarity;
  habitat?: 'surface' | 'cave' | 'coral';
  locationHint?: string;
  glowColor?: string;
  bodyKind: FishBodyKind;
  carryMode: CatchCarryMode;
  minWeightKg: number;
  maxWeightKg: number;
  pullDurationSec: number;
  shadowScale: number;
  rareWeight?: number;
  bodyColor: string;
  bellyColor: string;
  finColor: string;
  accentColor?: string;
  desc: string;
}

export function getFishLocationHint(fish: FishDef): string {
  if (fish.locationHint) return fish.locationHint;
  if (fish.habitat === 'cave') {
    return fish.rarity === 'rare'
      ? 'Hồ nước ngầm trong Hang Động (hiếm)'
      : 'Hồ nước ngầm trong Hang Động';
  }
  if (fish.habitat === 'coral') {
    return fish.rarity === 'rare'
      ? 'Biển Đảo San Hô — câu từ bờ cát hoặc cầu tàu (hiếm)'
      : 'Biển Đảo San Hô — câu từ bờ cát hoặc cầu tàu';
  }
  return fish.rarity === 'rare'
    ? 'Suối & hồ nước trên Đảo Mây (hiếm)'
    : 'Suối & hồ nước trên Đảo Mây';
}

export const FISH_CATALOG: FishDef[] = [
  {
    id: 'fish_cloud_carp',
    name: 'Cá Chép Mây',
    rarity: 'common',
    bodyKind: 'carp',
    carryMode: 'hand',
    minWeightKg: 0.75,
    maxWeightKg: 2.65,
    pullDurationSec: 1.75,
    shadowScale: 1.0,
    bodyColor: '#E8854A',
    bellyColor: '#FFF3E0',
    finColor: '#F6B86C',
    desc: 'Loài cá hiền lành sống quanh dòng suối mát trên Đảo Mây.',
  },
  {
    id: 'fish_gold_stream',
    name: 'Cá Vàng Suối Ngọc',
    rarity: 'common',
    bodyKind: 'goldfish',
    carryMode: 'hand',
    minWeightKg: 0.22,
    maxWeightKg: 0.92,
    pullDurationSec: 1.4,
    shadowScale: 0.78,
    bodyColor: '#F59E0B',
    bellyColor: '#FEF3C7',
    finColor: '#FDBA74',
    desc: 'Chú cá vàng đuôi xòe óng ánh rất thích bơi gần cầu gỗ.',
  },
  {
    id: 'fish_clown_sky',
    name: 'Cá Hề Bầu Trời',
    rarity: 'common',
    bodyKind: 'clownfish',
    carryMode: 'hand',
    minWeightKg: 0.16,
    maxWeightKg: 0.64,
    pullDurationSec: 1.35,
    shadowScale: 0.72,
    bodyColor: '#F97316',
    bellyColor: '#FFFFFF',
    finColor: '#FB923C',
    accentColor: '#1E293B',
    desc: 'Bé cá sọc trắng cam tinh nghịch hay trốn cạnh lá sen.',
  },
  {
    id: 'fish_puffer_cloud',
    name: 'Cá Nóc Bóng Mây',
    rarity: 'common',
    bodyKind: 'puffer',
    carryMode: 'hand',
    minWeightKg: 0.45,
    maxWeightKg: 1.48,
    pullDurationSec: 1.65,
    shadowScale: 0.92,
    bodyColor: '#EAB308',
    bellyColor: '#FEF9C3',
    finColor: '#CA8A04',
    accentColor: '#92400E',
    desc: 'Hễ giật mình là phồng tròn như quả bóng nhỏ xíu đáng yêu.',
  },
  {
    id: 'fish_red_crab',
    name: 'Cua Đỏ Bờ Suối',
    rarity: 'common',
    bodyKind: 'crab',
    carryMode: 'hand',
    minWeightKg: 0.35,
    maxWeightKg: 1.35,
    pullDurationSec: 1.7,
    shadowScale: 0.88,
    bodyColor: '#EF4444',
    bellyColor: '#FECACA',
    finColor: '#DC2626',
    accentColor: '#991B1B',
    desc: 'Chú cua càng to hay bò ngang quanh đá cuội dưới lòng suối.',
  },
  {
    id: 'fish_glass_shrimp',
    name: 'Tôm Suối Pha Lê',
    rarity: 'common',
    bodyKind: 'shrimp',
    carryMode: 'hand',
    minWeightKg: 0.12,
    maxWeightKg: 0.48,
    pullDurationSec: 1.3,
    shadowScale: 0.7,
    bodyColor: '#FB7185',
    bellyColor: '#FFE4E6',
    finColor: '#F43F5E',
    accentColor: '#FECDD3',
    desc: 'Tôm suối trong veo, râu dài nhạy bén lướt cực nhanh.',
  },
  {
    id: 'fish_tiny_squid',
    name: 'Mực Ống Đảo Mây',
    rarity: 'common',
    bodyKind: 'squid',
    carryMode: 'hand',
    minWeightKg: 0.42,
    maxWeightKg: 1.6,
    pullDurationSec: 1.65,
    shadowScale: 0.88,
    bodyColor: '#F8FAFC',
    bellyColor: '#E0F2FE',
    finColor: '#F472B6',
    accentColor: '#EC4899',
    desc: 'Mực nhỏ phớt hồng với tám xúc tu mềm mại.',
  },
  {
    id: 'fish_pink_octopus',
    name: 'Bạch Tuộc Tròn Xinh',
    rarity: 'common',
    bodyKind: 'octopus',
    carryMode: 'hand',
    minWeightKg: 0.68,
    maxWeightKg: 2.25,
    pullDurationSec: 1.85,
    shadowScale: 0.96,
    bodyColor: '#EC4899',
    bellyColor: '#FBCFE8',
    finColor: '#DB2777',
    desc: 'Bạch tuộc tròn vo thân thiện, thích ôm chặt viên sỏi cuội.',
  },
  {
    id: 'fish_salmon_mist',
    name: 'Cá Hồi Sương Mai',
    rarity: 'common',
    bodyKind: 'carp',
    carryMode: 'hand',
    minWeightKg: 1.85,
    maxWeightKg: 4.9,
    pullDurationSec: 2.05,
    shadowScale: 1.18,
    bodyColor: '#38BDF8',
    bellyColor: '#F1F5F9',
    finColor: '#FB7185',
    desc: 'Cá hồi thân ánh bạc thích bơi ngược dòng gần chân thác.',
  },
  {
    id: 'fish_whisker_catfish',
    name: 'Cá Trê Râu Dài',
    rarity: 'common',
    bodyKind: 'catfish',
    carryMode: 'hug',
    minWeightKg: 5.2,
    maxWeightKg: 10.4,
    pullDurationSec: 2.25,
    shadowScale: 1.28,
    bodyColor: '#475569',
    bellyColor: '#CBD5E1',
    finColor: '#334155',
    accentColor: '#94A3B8',
    desc: 'Cá trê to khỏe râu dài, nặng tới nỗi phải ôm bằng cả hai tay!',
  },
  {
    id: 'fish_golden_koi',
    name: 'Cá Koi Hoàng Kim',
    rarity: 'rare',
    bodyKind: 'koi',
    carryMode: 'hand',
    minWeightKg: 1.6,
    maxWeightKg: 4.4,
    pullDurationSec: 2.15,
    shadowScale: 1.48,
    rareWeight: 34,
    bodyColor: '#FFFDF7',
    bellyColor: '#FEF3C7',
    finColor: '#F97316',
    accentColor: '#EF4444',
    desc: 'Giống cá Koi quý hiếm khoác hoa văn cam đỏ rực rỡ.',
  },
  {
    id: 'fish_royal_lobster',
    name: 'Tôm Hùm San Hô',
    rarity: 'rare',
    bodyKind: 'shrimp',
    carryMode: 'hug',
    minWeightKg: 3.4,
    maxWeightKg: 7.2,
    pullDurationSec: 2.35,
    shadowScale: 1.58,
    rareWeight: 24,
    bodyColor: '#DC2626',
    bellyColor: '#FCA5A5',
    finColor: '#F59E0B',
    accentColor: '#991B1B',
    desc: 'Tôm hùm càng lớn màu đỏ thắm cực hiếm ở vùng nước sâu.',
  },
  {
    id: 'fish_giant_squid',
    name: 'Mực Khổng Lồ Đảo Mây',
    rarity: 'rare',
    bodyKind: 'squid',
    carryMode: 'hug',
    minWeightKg: 8.5,
    maxWeightKg: 15.8,
    pullDurationSec: 2.55,
    shadowScale: 1.78,
    rareWeight: 18,
    bodyColor: '#8B5CF6',
    bellyColor: '#EDE9FE',
    finColor: '#6D28D9',
    accentColor: '#C4B5FD',
    desc: 'Chú mực khổng lồ màu tím mộng mơ nặng trĩu cả vòng tay.',
  },
  {
    id: 'fish_moon_sunfish',
    name: 'Cá Mặt Trăng Bạc',
    rarity: 'rare',
    bodyKind: 'moonfish',
    carryMode: 'hug',
    minWeightKg: 12.0,
    maxWeightKg: 19.6,
    pullDurationSec: 2.65,
    shadowScale: 1.9,
    rareWeight: 14,
    bodyColor: '#60A5FA',
    bellyColor: '#EFF6FF',
    finColor: '#3B82F6',
    accentColor: '#FDE047',
    desc: 'Sinh vật hiếm hình tròn phát ánh bạc dịu giữa hồ nước.',
  },
  {
    id: 'fish_pink_dolphin',
    name: 'Cá Heo Hồng',
    rarity: 'rare',
    bodyKind: 'dolphin',
    carryMode: 'hug',
    minWeightKg: 18.5,
    maxWeightKg: 27.5,
    pullDurationSec: 2.85,
    shadowScale: 2.08,
    rareWeight: 10,
    bodyColor: '#F472B6',
    bellyColor: '#FFF1F2',
    finColor: '#EC4899',
    accentColor: '#FBCFE8',
    desc: 'Truyền thuyết hiền hòa của dòng suối mây! Quá to nên bạn phải cất cần và ôm trọn trên tay.',
  },
  {
    id: 'fish_cave_lantern',
    name: 'Cá Đèn Lồng Hang Sâu',
    rarity: 'common',
    habitat: 'cave',
    glowColor: '#38BDF8',
    bodyKind: 'catfish',
    carryMode: 'hand',
    minWeightKg: 0.85,
    maxWeightKg: 2.4,
    pullDurationSec: 1.75,
    shadowScale: 1.0,
    bodyColor: '#0284C7',
    bellyColor: '#BAE6FD',
    finColor: '#38BDF8',
    accentColor: '#7DD3FC',
    desc: 'Chú cá hang động phát ánh sáng xanh lam rực rỡ giữa hồ nước ngầm tối.',
  },
  {
    id: 'fish_cave_crystal_carp',
    name: 'Cá Chép Pha Lê Ngầm',
    rarity: 'common',
    habitat: 'cave',
    glowColor: '#2DD4BF',
    bodyKind: 'carp',
    carryMode: 'hand',
    minWeightKg: 0.65,
    maxWeightKg: 1.95,
    pullDurationSec: 1.65,
    shadowScale: 0.96,
    bodyColor: '#0D9488',
    bellyColor: '#CCFBF1',
    finColor: '#5EEAD4',
    accentColor: '#99F6E4',
    desc: 'Vảy cá ánh ngọc bích lấp lánh như pha lê trong làn nước ngầm mát lạnh.',
  },
  {
    id: 'fish_cave_glow_puffer',
    name: 'Cá Nóc Dạ Quang',
    rarity: 'common',
    habitat: 'cave',
    glowColor: '#C084FC',
    bodyKind: 'puffer',
    carryMode: 'hand',
    minWeightKg: 0.55,
    maxWeightKg: 1.7,
    pullDurationSec: 1.7,
    shadowScale: 0.94,
    bodyColor: '#9333EA',
    bellyColor: '#F3E8FF',
    finColor: '#C084FC',
    accentColor: '#E9D5FF',
    desc: 'Thân tròn xoe tỏa ánh tím huyền ảo như ngọn đèn lồng mini dưới hang.',
  },
  {
    id: 'fish_cave_lumina_squid',
    name: 'Mực Tinh Tú Hầm Ngầm',
    rarity: 'rare',
    habitat: 'cave',
    glowColor: '#F472B6',
    bodyKind: 'squid',
    carryMode: 'hug',
    minWeightKg: 4.8,
    maxWeightKg: 9.2,
    pullDurationSec: 2.4,
    shadowScale: 1.56,
    rareWeight: 30,
    bodyColor: '#DB2777',
    bellyColor: '#FCE7F3',
    finColor: '#F472B6',
    accentColor: '#FDE047',
    desc: 'Loài mực phát sáng quý hiếm của hồ nước ngầm, đốm sáng nhấp nháy dọc xúc tu.',
  },
  {
    id: 'fish_coral_butterfly',
    name: 'Cá Bướm San Hô',
    rarity: 'common',
    habitat: 'coral',
    bodyKind: 'clownfish',
    carryMode: 'hand',
    minWeightKg: 0.28,
    maxWeightKg: 0.95,
    pullDurationSec: 1.5,
    shadowScale: 0.85,
    bodyColor: '#FACC15',
    bellyColor: '#FFFBEB',
    finColor: '#06B6D4',
    accentColor: '#0F172A',
    desc: 'Cá bướm vàng rực sọc ngọc hay bơi lượn quanh cầu tàu Đảo San Hô.',
  },
  {
    id: 'fish_coral_tang',
    name: 'Cá Đuôi Gai Xanh Ngọc',
    rarity: 'common',
    habitat: 'coral',
    bodyKind: 'goldfish',
    carryMode: 'hand',
    minWeightKg: 0.45,
    maxWeightKg: 1.45,
    pullDurationSec: 1.65,
    shadowScale: 0.92,
    bodyColor: '#0284C7',
    bellyColor: '#E0F2FE',
    finColor: '#FDE047',
    accentColor: '#1E293B',
    desc: 'Sắc xanh lam óng ánh cùng chiếc đuôi vàng chanh nổi bật dưới nắng biển.',
  },
  {
    id: 'fish_coral_red_snapper',
    name: 'Cá Hồng Rạn San Hô',
    rarity: 'common',
    habitat: 'coral',
    bodyKind: 'carp',
    carryMode: 'hand',
    minWeightKg: 1.15,
    maxWeightKg: 3.6,
    pullDurationSec: 1.9,
    shadowScale: 1.12,
    bodyColor: '#FB7185',
    bellyColor: '#FFF1F2',
    finColor: '#F43F5E',
    desc: 'Chú cá biển thịt ngọt khỏe khoắn ưa vùng nước xanh quanh bãi cát trắng.',
  },
  {
    id: 'fish_coral_lionfish',
    name: 'Cá Sư Tử Vằn Đỏ',
    rarity: 'common',
    habitat: 'coral',
    bodyKind: 'puffer',
    carryMode: 'hand',
    minWeightKg: 0.55,
    maxWeightKg: 1.85,
    pullDurationSec: 1.75,
    shadowScale: 0.98,
    bodyColor: '#EF4444',
    bellyColor: '#FFFDF7',
    finColor: '#DC2626',
    accentColor: '#7F1D1D',
    desc: 'Vây xòe sọc đỏ kem lộng lẫy như vũ công giữa rạn san hô.',
  },
  {
    id: 'fish_coral_tuna',
    name: 'Cá Ngừ Đại Dương',
    rarity: 'rare',
    habitat: 'coral',
    bodyKind: 'carp',
    carryMode: 'hug',
    minWeightKg: 9.5,
    maxWeightKg: 24.0,
    pullDurationSec: 2.55,
    shadowScale: 1.65,
    rareWeight: 28,
    bodyColor: '#1D4ED8',
    bellyColor: '#F1F5F9',
    finColor: '#FBBF24',
    accentColor: '#0F172A',
    desc: 'Cá ngừ đại dương thân chắc khỏe lướt cực nhanh ngoài khơi Đảo San Hô!',
  },
  {
    id: 'fish_coral_grouper',
    name: 'Cá Mú Nghệ San Hô',
    rarity: 'rare',
    habitat: 'coral',
    glowColor: '#FDE047',
    bodyKind: 'catfish',
    carryMode: 'hug',
    minWeightKg: 11.2,
    maxWeightKg: 24.5,
    pullDurationSec: 2.65,
    shadowScale: 1.82,
    rareWeight: 20,
    bodyColor: '#EAB308',
    bellyColor: '#FEF9C3',
    finColor: '#CA8A04',
    accentColor: '#713F12',
    desc: 'Loài cá mú vàng rực khổng lồ sống quanh hang hốc rạn san hô sâu, nặng trĩu cả vòng tay!',
  },
  {
    id: 'fish_coral_marlin',
    name: 'Cá Kiếm Lam Đại Dương',
    rarity: 'rare',
    habitat: 'coral',
    bodyKind: 'koi',
    carryMode: 'hug',
    minWeightKg: 16.0,
    maxWeightKg: 34.0,
    pullDurationSec: 2.9,
    shadowScale: 2.05,
    rareWeight: 12,
    bodyColor: '#1E3A8A',
    bellyColor: '#F8FAFC',
    finColor: '#38BDF8',
    accentColor: '#93C5FD',
    desc: 'Chiến binh tốc độ của vùng biển khơi Đảo San Hô! Vây lưng xanh biếc cực kỳ oai vệ khi kéo lên bờ.',
  },
  {
    id: 'fish_coral_mandarin',
    name: 'Cá Trạng Nguyên Rạn Đá',
    rarity: 'common',
    habitat: 'coral',
    bodyKind: 'goldfish',
    carryMode: 'hand',
    minWeightKg: 0.14,
    maxWeightKg: 0.52,
    pullDurationSec: 1.45,
    shadowScale: 0.78,
    bodyColor: '#06B6D4',
    bellyColor: '#FFEDD5',
    finColor: '#F97316',
    accentColor: '#1E3A8A',
    desc: 'Chú cá nhỏ khoác hoa văn xanh ngọc viền cam rực rỡ nô đùa giữa khe san hô.',
  },
  {
    id: 'fish_coral_cuttlefish',
    name: 'Mực Nang Đảo San Hô',
    rarity: 'common',
    habitat: 'coral',
    bodyKind: 'cuttlefish',
    carryMode: 'hand',
    minWeightKg: 0.65,
    maxWeightKg: 2.15,
    pullDurationSec: 1.8,
    shadowScale: 0.96,
    bodyColor: '#FDBA74',
    bellyColor: '#FFFBEB',
    finColor: '#F59E0B',
    accentColor: '#92400E',
    desc: 'Thân tròn dẹt vằn sóng caramel với viền vây gợn sóng rất điệu nghệ.',
  },
  {
    id: 'fish_coral_red_squid',
    name: 'Mực Đỏ Đại Dương',
    rarity: 'common',
    habitat: 'coral',
    bodyKind: 'squid',
    carryMode: 'hand',
    minWeightKg: 0.58,
    maxWeightKg: 2.35,
    pullDurationSec: 1.85,
    shadowScale: 1.0,
    bodyColor: '#DC2626',
    bellyColor: '#FECACA',
    finColor: '#B91C1C',
    accentColor: '#FEF2F2',
    desc: 'Loài mực đỏ au nhanh nhẹn thường xuất hiện quanh vùng nước sâu gần cầu tàu.',
  },
  {
    id: 'fish_coral_parrotfish',
    name: 'Cá Vẹt Cầu Vồng',
    rarity: 'common',
    habitat: 'coral',
    glowColor: '#67E8F9',
    bodyKind: 'carp',
    carryMode: 'hand',
    minWeightKg: 0.65,
    maxWeightKg: 2.2,
    pullDurationSec: 1.65,
    shadowScale: 0.96,
    bodyColor: '#14B8A6',
    bellyColor: '#FDF2F8',
    finColor: '#F472B6',
    accentColor: '#FACC15',
    desc: 'Sắc xanh ngọc pha hồng rực rỡ lấp lánh dưới làn nước trong veo Đảo San Hô.',
  },
  {
    id: 'fish_coral_opah',
    name: 'Cá Mặt Trời Đỏ Biển Sâu',
    rarity: 'rare',
    habitat: 'coral',
    glowColor: '#FDBA74',
    bodyKind: 'moonfish',
    carryMode: 'hug',
    minWeightKg: 5.8,
    maxWeightKg: 14.5,
    pullDurationSec: 2.25,
    shadowScale: 1.48,
    rareWeight: 26,
    bodyColor: '#FB7185',
    bellyColor: '#FFF1F2',
    finColor: '#F97316',
    accentColor: '#FDE047',
    desc: 'Thân tròn ánh hồng cam lấm tấm đốm trắng bạc hiếm gặp ngoài khơi rạn san hô.',
  },
  {
    id: 'fish_coral_king_crab',
    name: 'Cua Hoàng Đế San Hô',
    rarity: 'rare',
    habitat: 'coral',
    bodyKind: 'crab',
    carryMode: 'hug',
    minWeightKg: 3.6,
    maxWeightKg: 9.4,
    pullDurationSec: 2.35,
    shadowScale: 1.5,
    rareWeight: 24,
    bodyColor: '#EA580C',
    bellyColor: '#FFEDD5',
    finColor: '#C2410C',
    accentColor: '#FDBA74',
    desc: 'Chú cua càng cam rực đồ sộ ẩn mình dưới vùng nước sâu quanh Đảo San Hô.',
  },
];

export const LEGACY_FISH_ID_MAP: Record<string, string> = {
  fish_coral_nemo: 'fish_coral_mandarin',
  fish_coral_moon_jelly: 'fish_coral_parrotfish',
  fish_coral_neon_jelly: 'fish_coral_opah',
  fish_coral_red_octopus: 'fish_coral_king_crab',
  fish_coral_stingray: 'fish_coral_grouper',
  fish_coral_babyshark: 'fish_coral_marlin',
};

export function normalizeFishId(fishId: string): string {
  return LEGACY_FISH_ID_MAP[fishId] ?? fishId;
}

export function getFishDef(fishId: string): FishDef {
  const normalized = normalizeFishId(fishId);
  return FISH_CATALOG.find((f) => f.id === normalized) ?? FISH_CATALOG[0];
}

const FISH_XU_RANGES: Record<string, [number, number]> = {
  fish_glass_shrimp: [5, 8],
  fish_clown_sky: [5, 8],
  fish_gold_stream: [6, 9],
  fish_red_crab: [6, 10],
  fish_tiny_squid: [7, 10],
  fish_puffer_cloud: [7, 11],
  fish_pink_octopus: [8, 12],
  fish_cloud_carp: [8, 12],
  fish_salmon_mist: [9, 14],
  fish_whisker_catfish: [11, 16],
  fish_golden_koi: [26, 36],
  fish_royal_lobster: [34, 46],
  fish_giant_squid: [42, 56],
  fish_moon_sunfish: [50, 64],
  fish_pink_dolphin: [58, 72],
  fish_cave_glow_puffer: [10, 14],
  fish_cave_crystal_carp: [11, 15],
  fish_cave_lantern: [12, 16],
  fish_cave_lumina_squid: [44, 62],
  fish_coral_butterfly: [9, 12],
  fish_coral_tang: [10, 14],
  fish_coral_red_snapper: [12, 15],
  fish_coral_lionfish: [13, 17],
  fish_coral_tuna: [40, 52],
  fish_coral_grouper: [50, 64],
  fish_coral_marlin: [60, 76],
  fish_coral_mandarin: [9, 12],
  fish_coral_cuttlefish: [11, 15],
  fish_coral_red_squid: [13, 17],
  fish_coral_parrotfish: [10, 14],
  fish_coral_opah: [36, 48],
  fish_coral_king_crab: [42, 56],
};

export function computeFishXuValue(def: FishDef, weightKg: number): number {
  const span = def.maxWeightKg - def.minWeightKg;
  const ratio =
    span > 0
      ? Math.max(0, Math.min(1, (weightKg - def.minWeightKg) / span))
      : 0.5;
  const range =
    FISH_XU_RANGES[def.id] ??
    (def.rarity === 'rare'
      ? def.habitat === 'cave'
        ? [44, 62]
        : def.habitat === 'coral'
          ? [40, 72]
          : [30, 58]
      : def.habitat === 'cave' || def.habitat === 'coral'
        ? [10, 16]
        : [6, 12]);
  return Math.round(range[0] + ratio * (range[1] - range[0]));
}

export function rollFishCatch(
  inCave = false,
  mapKind: 'island' | 'valley' | 'coral' = 'island',
): {
  def: FishDef;
  weightKg: number;
  xuValue: number;
} {
  const pool = FISH_CATALOG.filter((f) => {
    if (inCave) return f.habitat === 'cave';
    if (mapKind === 'coral') return f.habitat === 'coral';
    return f.habitat !== 'cave' && f.habitat !== 'coral';
  });
  const rareChance = inCave ? 0.14 : mapKind === 'coral' ? 0.12 : 0.10;
  const wantRare = Math.random() < rareChance;
  const rarePool = pool.filter((f) => f.rarity === 'rare');
  const commonPool = pool.filter((f) => f.rarity === 'common');

  let def: FishDef;
  if (wantRare && rarePool.length > 0) {
    const totalW = rarePool.reduce((sum, f) => sum + (f.rareWeight ?? 10), 0);
    let r = Math.random() * totalW;
    def = rarePool[rarePool.length - 1];
    for (const cand of rarePool) {
      r -= cand.rareWeight ?? 10;
      if (r <= 0) {
        def = cand;
        break;
      }
    }
  } else {
    def = commonPool[Math.floor(Math.random() * commonPool.length)] ?? pool[0] ?? FISH_CATALOG[0];
  }

  const rawWeight =
    def.minWeightKg + Math.random() * (def.maxWeightKg - def.minWeightKg);
  const weightKg = Math.round(rawWeight * 100) / 100;
  const xuValue = computeFishXuValue(def, weightKg);
  return { def, weightKg, xuValue };
}
