export type SeaRarity = 'common' | 'rare';

export type SeaCatchMethod = 'tongs' | 'rod';
export type SeaSpawnZone = 'beach' | 'seabed' | 'ocean';

export type SeaBehavior =
  | 'glide'
  | 'swim_mid'
  | 'crawl_seabed'
  | 'perch_coral';

export interface SeaCreatureDef {
  id: string;
  name: string;
  rarity: SeaRarity;
  catchMethod: SeaCatchMethod;
  spawnZone: SeaSpawnZone;
  behavior: SeaBehavior;
  carryMode: 'hand' | 'hug';
  minWeightKg: number;
  maxWeightKg: number;
  baseXu: number;
  spawnWeight: number;
  accentColor: string;
  glowColor?: string;
  habitatHint: string;
  description: string;
}

export const SEA_CATALOG: SeaCreatureDef[] = [
  {
    id: 'sea_starfish',
    name: 'Sao Biển Hồng Ngọc',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'seabed',
    behavior: 'crawl_seabed',
    carryMode: 'hand',
    minWeightKg: 0.25,
    maxWeightKg: 0.95,
    baseXu: 15,
    spawnWeight: 18,
    accentColor: '#F43F5E',
    habitatHint: 'Bám trên cát đáy biển — dùng Kẹp biển khi lặn',
    description: 'Năm cánh hồng rực lấm tấm chấm ngọc trai dưới nắng xuyên mặt biển.',
  },
  {
    id: 'sea_urchin',
    name: 'Nhum Biển Gai Tím',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'seabed',
    behavior: 'perch_coral',
    carryMode: 'hand',
    minWeightKg: 0.2,
    maxWeightKg: 0.72,
    baseXu: 17,
    spawnWeight: 16,
    accentColor: '#7E22CE',
    habitatHint: 'Đậu trên mỏm đá đáy biển — dùng Kẹp biển để gắp an toàn',
    description: 'Cầu gai tím than óng ánh đung đưa nhẹ theo dòng hải lưu.',
  },
  {
    id: 'sea_hermit',
    name: 'Ốc Mượn Hồn Ngọc Trai',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'beach',
    behavior: 'crawl_seabed',
    carryMode: 'hand',
    minWeightKg: 0.3,
    maxWeightKg: 1.1,
    baseXu: 20,
    spawnWeight: 16,
    accentColor: '#FB923C',
    habitatHint: 'Bò lon ton trên bãi cát vàng — dùng Kẹp biển để bắt',
    description: 'Chú cua nhỏ đeo vỏ ốc xoắn hồng phớt lấp lánh trên bờ biển nắng ấm.',
  },
  {
    id: 'sea_nudibranch',
    name: 'Sên Biển Cầu Vồng',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'seabed',
    behavior: 'crawl_seabed',
    carryMode: 'hand',
    minWeightKg: 0.12,
    maxWeightKg: 0.45,
    baseXu: 24,
    spawnWeight: 14,
    accentColor: '#06B6D4',
    glowColor: '#67E8F9',
    habitatHint: 'Trườn nhẹ dưới đáy rạn san hô — dùng Kẹp biển để bắt',
    description: 'Thân xanh lam viền cam chói như dải ruy băng nhỏ dưới đáy đại dương.',
  },
  {
    id: 'sea_lobster',
    name: 'Tôm Hùm Rạn San Hô',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'seabed',
    behavior: 'crawl_seabed',
    carryMode: 'hand',
    minWeightKg: 0.9,
    maxWeightKg: 3.4,
    baseXu: 27,
    spawnWeight: 13,
    accentColor: '#EA580C',
    habitatHint: 'Bò gần vòm đá & bụi san hô đáy biển — dùng Kẹp biển',
    description: 'Bộ giáp đỏ cam điểm râu vàng dài kiêu hãnh bảo vệ lãnh địa đáy biển.',
  },
  {
    id: 'sea_pearl_clam',
    name: 'Sò Tai Tượng Ngọc Trai',
    rarity: 'rare',
    catchMethod: 'tongs',
    spawnZone: 'seabed',
    behavior: 'perch_coral',
    carryMode: 'hug',
    minWeightKg: 4.5,
    maxWeightKg: 12.5,
    baseXu: 82,
    spawnWeight: 6,
    accentColor: '#38BDF8',
    glowColor: '#FFFBEB',
    habitatHint: 'Nằm sâu dưới thềm rạn san hô — dùng Kẹp biển gắp',
    description: 'Kho báu đáy biển với lớp môi xanh ngọc ôm trọn viên trân châu rực rỡ.',
  },
  {
    id: 'sea_crab_coral',
    name: 'Cua Đỏ San Hô',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'beach',
    behavior: 'crawl_seabed',
    carryMode: 'hand',
    minWeightKg: 0.4,
    maxWeightKg: 1.35,
    baseXu: 18,
    spawnWeight: 16,
    accentColor: '#EF4444',
    habitatHint: 'Bò dọc mép bãi cát & đá bờ đảo — dùng Kẹp biển bắt',
    description: 'Đôi càng đỏ tươi chắc khỏe thích ẩn mình cạnh vỏ sò trắng.',
  },
  {
    id: 'sea_sand_crab',
    name: 'Còng Biển Đỏ',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'beach',
    behavior: 'crawl_seabed',
    carryMode: 'hand',
    minWeightKg: 0.15,
    maxWeightKg: 0.55,
    baseXu: 16,
    spawnWeight: 19,
    accentColor: '#F43F5E',
    habitatHint: 'Chạy ngang cực nhanh trên bãi cát vàng — rón rén dùng Kẹp biển',
    description: 'Đôi mắt dựng đứng tinh ranh, thấy bước chân mạnh là vội đào hang trốn mất!',
  },
  {
    id: 'sea_sand_bubbler',
    name: 'Dã Tràng Xe Cát',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'beach',
    behavior: 'crawl_seabed',
    carryMode: 'hand',
    minWeightKg: 0.08,
    maxWeightKg: 0.28,
    baseXu: 15,
    spawnWeight: 20,
    accentColor: '#F59E0B',
    habitatHint: 'Bò quanh những viên cát tròn trên bãi biển — dùng Kẹp biển',
    description: 'Chú cua bé xíu chăm chỉ vo từng viên cát nhỏ xinh dọc bờ sóng vỗ.',
  },
  {
    id: 'sea_clam_yellow',
    name: 'Nghêu Vàng Ngọc',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'beach',
    behavior: 'perch_coral',
    carryMode: 'hand',
    minWeightKg: 0.18,
    maxWeightKg: 0.65,
    baseXu: 16,
    spawnWeight: 18,
    accentColor: '#FACC15',
    habitatHint: 'Nằm mép cát ẩm bờ Đảo San Hô — dùng Kẹp biển nhặt',
    description: 'Lớp vỏ vàng mơ láng mịn sáng bóng dưới ánh nắng rực rỡ vùng nhiệt đới.',
  },
  {
    id: 'sea_flower_crab',
    name: 'Ghẹ Xanh Hoa',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'seabed',
    behavior: 'crawl_seabed',
    carryMode: 'hand',
    minWeightKg: 0.45,
    maxWeightKg: 1.65,
    baseXu: 24,
    spawnWeight: 15,
    accentColor: '#0EA5E9',
    habitatHint: 'Bò trên thảm cỏ biển đáy Đảo San Hô — dùng Kẹp biển bắt',
    description: 'Mai xanh vân hoa cẩm thạch đặc trưng với cặp càng dài xanh biếc.',
  },
  {
    id: 'sea_mantis_shrimp',
    name: 'Tôm Tít Ngũ Sắc',
    rarity: 'rare',
    catchMethod: 'tongs',
    spawnZone: 'seabed',
    behavior: 'crawl_seabed',
    carryMode: 'hand',
    minWeightKg: 0.35,
    maxWeightKg: 1.25,
    baseXu: 62,
    spawnWeight: 7,
    accentColor: '#10B981',
    glowColor: '#6EE7B7',
    habitatHint: 'Ẩn mình giữa thềm đá rạn san hô sâu — dùng Kẹp biển gắp',
    description: 'Khoác bộ giáp ngọc lục bảo pha tím cực hiếm với cặp chùy siêu tốc.',
  },
  {
    id: 'sea_live_coral_fan',
    name: 'San Hô Quạt Sống',
    rarity: 'common',
    catchMethod: 'tongs',
    spawnZone: 'seabed',
    behavior: 'perch_coral',
    carryMode: 'hand',
    minWeightKg: 0.55,
    maxWeightKg: 1.9,
    baseXu: 22,
    spawnWeight: 15,
    accentColor: '#EC4899',
    glowColor: '#F9A8D4',
    habitatHint: 'Mọc trên nền san hô đáy biển — dùng Kẹp biển thu hoạch nhẹ nhàng',
    description: 'Nhánh san hô quạt hồng rực rung rinh mềm mại như cánh bướm biển.',
  },
  {
    id: 'sea_live_coral_brain',
    name: 'San Hô Não Ngọc',
    rarity: 'rare',
    catchMethod: 'tongs',
    spawnZone: 'seabed',
    behavior: 'perch_coral',
    carryMode: 'hand',
    minWeightKg: 1.2,
    maxWeightKg: 3.8,
    baseXu: 66,
    spawnWeight: 7,
    accentColor: '#A855F7',
    glowColor: '#D8B4FE',
    habitatHint: 'Phát sáng dịu dưới đáy biển sâu — dùng Kẹp biển thu thập',
    description: 'Khối san hô não chạm khắc đường vân phát sáng huyền ảo như ngọc cổ.',
  },
  {
    id: 'sea_jelly_moon',
    name: 'Sứa Mặt Trăng',
    rarity: 'common',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'swim_mid',
    carryMode: 'hand',
    minWeightKg: 0.4,
    maxWeightKg: 1.8,
    baseXu: 19,
    spawnWeight: 16,
    accentColor: '#7DD3FC',
    glowColor: '#BAE6FD',
    habitatHint: 'Bơi ở vùng nước Đảo San Hô — dùng Cần câu từ bờ hoặc cầu tàu',
    description: 'Chiếc dù trong suốt phập phồng nhịp nhàng giữa luồng sáng mặt trời.',
  },
  {
    id: 'sea_turtle',
    name: 'Rùa Biển Xanh',
    rarity: 'common',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'glide',
    carryMode: 'hug',
    minWeightKg: 8.5,
    maxWeightKg: 24.0,
    baseXu: 28,
    spawnWeight: 13,
    accentColor: '#10B981',
    habitatHint: 'Bơi ngoài khơi Đảo San Hô — chỉ câu được bằng Cần câu',
    description: 'Vỗ đôi vây dài uyển chuyển như đang bay giữa làn nước xanh biếc.',
  },
  {
    id: 'sea_seahorse',
    name: 'Cá Ngựa Vàng',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'swim_mid',
    carryMode: 'hand',
    minWeightKg: 0.1,
    maxWeightKg: 0.48,
    baseXu: 52,
    spawnWeight: 8,
    accentColor: '#F59E0B',
    glowColor: '#FDE68A',
    habitatHint: 'Lơ lửng cạnh rừng tảo bẹ — câu bằng Cần câu từ cầu tàu',
    description: 'Sinh vật bé xinh ánh vàng mật ong với chiếc đuôi xoắn đáng yêu.',
  },
  {
    id: 'sea_eel',
    name: 'Lươn Dải Ngọc',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'swim_mid',
    carryMode: 'hand',
    minWeightKg: 1.4,
    maxWeightKg: 4.2,
    baseXu: 58,
    spawnWeight: 7,
    accentColor: '#2563EB',
    glowColor: '#FACC15',
    habitatHint: 'Uốn lượn ngoài vùng biển sâu — câu bằng Cần câu',
    description: 'Thân dài xanh coban điểm vây lưng vàng óng uốn mình như dải lụa.',
  },
  {
    id: 'sea_jelly_coral',
    name: 'Sứa San Hô Phát Sáng',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'swim_mid',
    carryMode: 'hand',
    minWeightKg: 0.6,
    maxWeightKg: 2.4,
    baseXu: 64,
    spawnWeight: 7,
    accentColor: '#EC4899',
    glowColor: '#F472B6',
    habitatHint: 'Tỏa sáng hồng tím ngoài vùng nước sâu — câu bằng Cần câu',
    description: 'Xúc tu ánh neon lấp lánh như chiếc đèn lồng cổ tích giữa lòng biển.',
  },
  {
    id: 'sea_octopus',
    name: 'Bạch Tuộc Vòng Xanh',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'swim_mid',
    carryMode: 'hand',
    minWeightKg: 0.5,
    maxWeightKg: 1.9,
    baseXu: 66,
    spawnWeight: 6,
    accentColor: '#FBBF24',
    glowColor: '#38BDF8',
    habitatHint: 'Bơi quanh bãi đá ngầm — chỉ câu bằng Cần câu',
    description: 'Chú bạch tuộc nhỏ lanh lợi với những vòng tròn xanh lam phát sáng.',
  },
  {
    id: 'sea_nautilus',
    name: 'Ốc Anh Vũ Cổ',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'swim_mid',
    carryMode: 'hand',
    minWeightKg: 0.85,
    maxWeightKg: 2.6,
    baseXu: 70,
    spawnWeight: 6,
    accentColor: '#FDBA74',
    habitatHint: 'Bơi giật lùi ngoài rạn san hô sâu — câu bằng Cần câu',
    description: 'Hóa thạch sống quý giá mang lớp vỏ xoắn vằn nâu kem tuyệt mỹ.',
  },
  {
    id: 'sea_manta',
    name: 'Cá Đuối Manta',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'glide',
    carryMode: 'hug',
    minWeightKg: 18.0,
    maxWeightKg: 46.0,
    baseXu: 78,
    spawnWeight: 5,
    accentColor: '#0F766E',
    glowColor: '#5EEAD4',
    habitatHint: 'Sải cánh rộng ngoài khơi Đảo San Hô — câu bằng Cần câu',
    description: 'Đôi cánh rộng mềm mại như tấm thảm nhung lướt êm giữa đại dương.',
  },
  {
    id: 'sea_clown_reef',
    name: 'Cá Hề Hải Quỳ',
    rarity: 'common',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'swim_mid',
    carryMode: 'hand',
    minWeightKg: 0.18,
    maxWeightKg: 0.65,
    baseXu: 16,
    spawnWeight: 18,
    accentColor: '#FB923C',
    habitatHint: 'Bơi quanh khóm hải quỳ — câu bằng Cần câu',
    description: 'Chú cá cam rực ba sọc trắng ngọc lanh lợi nô đùa giữa làn nước ấm.',
  },
  {
    id: 'sea_angelfish',
    name: 'Cá Thần Tiên Hoàng Gia',
    rarity: 'common',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'swim_mid',
    carryMode: 'hand',
    minWeightKg: 0.35,
    maxWeightKg: 1.2,
    baseXu: 21,
    spawnWeight: 15,
    accentColor: '#FACC15',
    glowColor: '#38BDF8',
    habitatHint: 'Câu dọc cầu tàu gỗ Đảo San Hô bằng Cần câu',
    description: 'Vây vàng chanh viền xanh lam óng ánh cực kỳ thanh lịch dưới ánh nắng.',
  },
  {
    id: 'sea_puffer_reef',
    name: 'Cá Nóc Gai San Hô',
    rarity: 'common',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'swim_mid',
    carryMode: 'hand',
    minWeightKg: 0.45,
    maxWeightKg: 1.5,
    baseXu: 22,
    spawnWeight: 14,
    accentColor: '#FDE047',
    habitatHint: 'Bơi quanh vùng nước nông — câu bằng Cần câu',
    description: 'Thân tròn xoe chấm bi nâu đáng yêu hay phồng má khi mắc câu.',
  },
  {
    id: 'sea_dolphin_ocean',
    name: 'Cá Heo Đại Dương',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'glide',
    carryMode: 'hug',
    minWeightKg: 42.0,
    maxWeightKg: 68.0,
    baseXu: 90,
    spawnWeight: 5,
    accentColor: '#38BDF8',
    glowColor: '#BAE6FD',
    habitatHint: 'Vùng nước sâu ngoài khơi Đảo San Hô — câu bằng Cần câu',
    description: 'Chú cá heo xanh bạc thân thiện thích tung tăng nhảy sóng quanh đảo.',
  },
  {
    id: 'sea_whale_shark',
    name: 'Cá Mập Voi Đốm Trắng',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'glide',
    carryMode: 'hug',
    minWeightKg: 160.0,
    maxWeightKg: 260.0,
    baseXu: 98,
    spawnWeight: 4,
    accentColor: '#0284C7',
    glowColor: '#E0F2FE',
    habitatHint: 'Câu từ đầu cầu gỗ hướng ra biển sâu bằng Cần câu',
    description: 'Người khổng lồ hiền lành khoác tấm áo xanh thẫm đầy sao trắng lấp lánh.',
  },
  {
    id: 'sea_sperm_whale',
    name: 'Cá Nhà Táng Khổng Lồ',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'glide',
    carryMode: 'hug',
    minWeightKg: 320.0,
    maxWeightKg: 480.0,
    baseXu: 108,
    spawnWeight: 3,
    accentColor: '#475569',
    glowColor: '#94A3B8',
    habitatHint: 'Hiếm gặp khi câu ngoài khơi Đảo San Hô bằng Cần câu',
    description: 'Thợ lặn vĩ đại với chiếc đầu vuông đặc trưng, ôm nặng kín cả vòng tay!',
  },
  {
    id: 'sea_blue_whale',
    name: 'Cá Voi Xanh Đại Dương',
    rarity: 'rare',
    catchMethod: 'rod',
    spawnZone: 'ocean',
    behavior: 'glide',
    carryMode: 'hug',
    minWeightKg: 460.0,
    maxWeightKg: 680.0,
    baseXu: 120,
    spawnWeight: 2,
    accentColor: '#1D4ED8',
    glowColor: '#93C5FD',
    habitatHint: 'Thủy quái hiền huyền thoại — câu bằng Cần câu ngoài khơi',
    description: 'Sinh vật hùng vĩ nhất đại dương! Kéo được chú lên bờ sẽ ôm siêu khủng!',
  },
];

export const SEA_MAP = new Map<string, SeaCreatureDef>(
  SEA_CATALOG.map((s) => [s.id, s]),
);

export function getSeaDef(seaId: string): SeaCreatureDef {
  return SEA_MAP.get(seaId) ?? SEA_CATALOG[0];
}

function pickWeightedFromList(list: SeaCreatureDef[]): SeaCreatureDef {
  const safe = list.length > 0 ? list : SEA_CATALOG;
  const totalWeight = safe.reduce((sum, s) => sum + s.spawnWeight, 0);
  let r = Math.random() * totalWeight;
  for (const s of safe) {
    r -= s.spawnWeight;
    if (r <= 0) return s;
  }
  return safe[safe.length - 1];
}

export function pickSeaForBehavior(behavior: SeaBehavior): SeaCreatureDef {
  const pool = SEA_CATALOG.filter((s) => s.behavior === behavior);
  return pickWeightedFromList(pool);
}

export function pickSeaForOceanSwimmer(): SeaCreatureDef {
  const pool = SEA_CATALOG.filter((s) => s.catchMethod === 'rod');
  return pickWeightedFromList(pool);
}

export function pickSeaForTongsZone(zone: 'beach' | 'seabed'): SeaCreatureDef {
  const pool = SEA_CATALOG.filter(
    (s) => s.catchMethod === 'tongs' && s.spawnZone === zone,
  );
  return pickWeightedFromList(pool);
}

export function pickRandomSeaCatch(): {
  def: SeaCreatureDef;
  weightKg: number;
  xuValue: number;
} {
  const rodPool = SEA_CATALOG.filter((s) => s.catchMethod === 'rod');
  const wantRare = Math.random() < 0.22;
  const rarePool = rodPool.filter((s) => s.rarity === 'rare');
  const commonPool = rodPool.filter((s) => s.rarity === 'common');
  const pool = wantRare && rarePool.length > 0 ? rarePool : commonPool;
  const def = pickWeightedFromList(pool);
  const weightKg = rollSeaWeight(def);
  const xuValue = computeSeaXuValue(def, weightKg);
  return { def, weightKg, xuValue };
}

export function rollSeaWeight(def: SeaCreatureDef): number {
  const span = def.maxWeightKg - def.minWeightKg;
  const t = Math.pow(Math.random(), 1.25);
  return Number((def.minWeightKg + span * t).toFixed(2));
}

export function computeSeaXuValue(def: SeaCreatureDef, weightKg: number): number {
  const ratio =
    def.maxWeightKg > def.minWeightKg
      ? Math.max(0, Math.min(1, (weightKg - def.minWeightKg) / (def.maxWeightKg - def.minWeightKg)))
      : 0.5;
  // Gentle weight bonus (~16% max spread) so price scales fairly by rarity without huge weight gaps
  const weightBonus = 1 + ratio * 0.16;
  const rarityMult = def.rarity === 'rare' ? 1.12 : 1.0;
  return Math.max(5, Math.round(def.baseXu * weightBonus * rarityMult));
}

export function getSeaShadowScale(def: SeaCreatureDef): number {
  if (def.id === 'sea_blue_whale' || def.id === 'sea_sperm_whale') return 2.35;
  if (def.id === 'sea_whale_shark') return 2.05;
  if (def.id === 'sea_dolphin_ocean' || def.id === 'sea_manta' || def.id === 'sea_turtle') {
    return 1.5;
  }
  return def.rarity === 'rare' ? 1.25 : 0.95;
}

export function getSeaPullDurationSec(def: SeaCreatureDef): number {
  if (def.id === 'sea_blue_whale' || def.id === 'sea_sperm_whale') return 2.8;
  if (def.id === 'sea_whale_shark') return 2.55;
  if (def.carryMode === 'hug') return 2.15;
  return def.rarity === 'rare' ? 1.95 : 1.55;
}
