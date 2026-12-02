export type MushroomRarity = 'common' | 'rare';

export interface MushroomDef {
  id: string;
  name: string;
  rarity: MushroomRarity;
  isCommon: boolean;
  habitat?: 'island' | 'cave';
  locationHint: string;
  capColor: string;
  accentColor: string;
  stemColor: string;
  glowColor?: string;
  desc: string;
}

export const MUSHROOM_CATALOG: MushroomDef[] = [
  {
    id: 'mushroom_common',
    name: 'Nấm Thường',
    rarity: 'common',
    isCommon: true,
    habitat: 'island',
    locationHint: 'Gốc cây trên Đảo Mây',
    capColor: '#E5483F',
    accentColor: '#FFFDF7',
    stemColor: '#F5E7CE',
    desc: 'Loại nấm mọc thành cụm dưới gốc cây. Dù ngoài đảo có sắc đỏ, vàng hay hồng thì khi thu hái vào túi đều là Nấm Thường đỏ chấm trắng.',
  },
  {
    id: 'mushroom_glow_lantern',
    name: 'Nấm Đèn Lồng Ngọc',
    rarity: 'rare',
    isCommon: false,
    habitat: 'island',
    locationHint: 'Gốc cổ thụ trên Đảo Mây (hiếm)',
    capColor: '#22D3EE',
    accentColor: '#CFFAFE',
    stemColor: '#E6F9FC',
    glowColor: '#0EA5E9',
    desc: 'Loài nấm hiếm hình chuông tròn rủ xuống như chiếc đèn lồng phát ánh xanh lam dịu nhẹ dưới tán cây.',
  },
  {
    id: 'mushroom_coral_shelf',
    name: 'Nấm San Hô Tầng',
    rarity: 'rare',
    isCommon: false,
    habitat: 'island',
    locationHint: 'Thân cây rêu trên Đảo Mây (hiếm)',
    capColor: '#FB923C',
    accentColor: '#FFEDD5',
    stemColor: '#FFF7ED',
    desc: 'Nhiều tán nấm tròn mềm mại xếp tầng như san hô biển vươn ra từ thân gỗ rêu phong.',
  },
  {
    id: 'mushroom_golden_trumpet',
    name: 'Nấm Kèn Hoàng Kim',
    rarity: 'rare',
    isCommon: false,
    habitat: 'island',
    locationHint: 'Gốc cổ thụ tầng cao Đảo Mây (hiếm)',
    capColor: '#FACC15',
    accentColor: '#FEF9C3',
    stemColor: '#FDE68A',
    desc: 'Thân vươn loe tròn hình chiếc kèn vàng óng quý hiếm chỉ mọc lác đác quanh các gốc cổ thụ.',
  },
  {
    id: 'mushroom_amethyst_cluster',
    name: 'Nấm Thạch Anh Tím',
    rarity: 'rare',
    isCommon: false,
    habitat: 'island',
    locationHint: 'Gốc cây tầng cao Đảo Mây (hiếm)',
    capColor: '#A855F7',
    accentColor: '#F3E8FF',
    stemColor: '#FAF5FF',
    glowColor: '#9333EA',
    desc: 'Cụm nấm mũ tròn mượt tựa viên thạch anh tím óng ánh sương mai.',
  },
  {
    id: 'mushroom_cave_jelly',
    name: 'Nấm Huỳnh Quang Lam',
    rarity: 'common',
    isCommon: true,
    habitat: 'cave',
    locationHint: 'Vùng đất thần tiên trong Hang Động',
    capColor: '#48D6D2',
    accentColor: '#E0F9FA',
    stemColor: '#ECFEFF',
    glowColor: '#0EA5E9',
    desc: 'Cụm nấm mũ tròn mịn như thạch phát ánh sáng xanh lam êm dịu khắp nền hang động.',
  },
  {
    id: 'mushroom_cave_moonbell',
    name: 'Nấm Sứa Ánh Trăng',
    rarity: 'rare',
    isCommon: false,
    habitat: 'cave',
    locationHint: 'Góc sâu trong Hang Động (hiếm)',
    capColor: '#C084FC',
    accentColor: '#FCE7F3',
    stemColor: '#F5F3FF',
    glowColor: '#9333EA',
    desc: 'Loài nấm hang động quý hiếm có mũ sứa tròn nhiều tầng mềm mại tỏa ánh tím dịu.',
  },
];

export function getMushroomDef(mushroomId: string): MushroomDef {
  return (
    MUSHROOM_CATALOG.find((m) => m.id === mushroomId) ?? MUSHROOM_CATALOG[0]
  );
}

export const RARE_MUSHROOM_IDS = MUSHROOM_CATALOG.filter(
  (m) => !m.isCommon && m.habitat !== 'cave',
).map((m) => m.id);

export const CAVE_MUSHROOM_IDS = MUSHROOM_CATALOG.filter(
  (m) => m.habitat === 'cave',
).map((m) => m.id);

