export type MushroomRarity = 'common' | 'rare';

export interface MushroomDef {
  id: string;
  name: string;
  rarity: MushroomRarity;
  isCommon: boolean;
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
    capColor: '#22D3EE',
    accentColor: '#A5F3FC',
    stemColor: '#E0F7FA',
    glowColor: '#0EA5E9',
    desc: 'Loài nấm hiếm hình chuông rủ xuống như chiếc đèn lồng phát ánh xanh lam dịu nhẹ dưới tán cây.',
  },
  {
    id: 'mushroom_coral_shelf',
    name: 'Nấm San Hô Tầng',
    rarity: 'rare',
    isCommon: false,
    capColor: '#FB923C',
    accentColor: '#FDBA74',
    stemColor: '#FFEDD5',
    desc: 'Nhiều tán nấm xếp lớp như san hô biển vươn ra từ thân gỗ rêu phong.',
  },
  {
    id: 'mushroom_golden_trumpet',
    name: 'Nấm Kèn Hoàng Kim',
    rarity: 'rare',
    isCommon: false,
    capColor: '#FACC15',
    accentColor: '#FEF08A',
    stemColor: '#FDE68A',
    desc: 'Thân vươn loe tròn hình chiếc kèn vàng óng quý hiếm chỉ mọc lác đác quanh các gốc cổ thụ.',
  },
  {
    id: 'mushroom_amethyst_cluster',
    name: 'Nấm Tinh Thể Tím',
    rarity: 'rare',
    isCommon: false,
    capColor: '#A855F7',
    accentColor: '#E9D5FF',
    stemColor: '#F3E8FF',
    glowColor: '#9333EA',
    desc: 'Cụm nấm mũ góc cạnh tựa tinh thể thạch anh tím lấp lánh sương mai.',
  },
];

export function getMushroomDef(mushroomId: string): MushroomDef {
  return (
    MUSHROOM_CATALOG.find((m) => m.id === mushroomId) ?? MUSHROOM_CATALOG[0]
  );
}

export const RARE_MUSHROOM_IDS = MUSHROOM_CATALOG.filter((m) => !m.isCommon).map(
  (m) => m.id,
);
