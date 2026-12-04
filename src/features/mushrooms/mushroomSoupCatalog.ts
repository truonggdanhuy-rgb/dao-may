export interface MushroomSoupDef {
  id: string;
  name: string;
  mushroomId: string;
  mushroomQty: number;
  energyGain: number;
  happinessGain: number;
  petHappinessGain: number;
  sellPriceXu: number;
  bowlColor: string;
  brothColor: string;
  garnishColor: string;
  desc: string;
}

export const MUSHROOM_SOUP_CATALOG: MushroomSoupDef[] = [
  {
    id: 'soup_common',
    name: 'Súp Nấm Rừng Ấm',
    mushroomId: 'mushroom_common',
    mushroomQty: 1,
    energyGain: 18,
    happinessGain: 6,
    petHappinessGain: 6,
    sellPriceXu: 14,
    bowlColor: '#C27A48',
    brothColor: '#E99B4E',
    garnishColor: '#E5483F',
    desc: 'Chén súp nấm đỏ thơm béo nóng hổi, bé Trứng & sinh vật mê tít!',
  },
  {
    id: 'soup_glow_lantern',
    name: 'Súp Nấm Đèn Lồng Ngọc',
    mushroomId: 'mushroom_glow_lantern',
    mushroomQty: 1,
    energyGain: 26,
    happinessGain: 10,
    petHappinessGain: 8,
    sellPriceXu: 28,
    bowlColor: '#0F766E',
    brothColor: '#38BDF8',
    garnishColor: '#CFFAFE',
    desc: 'Nước súp lam ngọc dịu mắt phát sáng nhẹ, hồi Thể lực và Vui vẻ nhanh chóng.',
  },
  {
    id: 'soup_coral_shelf',
    name: 'Súp Nấm San Hô Cam',
    mushroomId: 'mushroom_coral_shelf',
    mushroomQty: 1,
    energyGain: 25,
    happinessGain: 9,
    petHappinessGain: 8,
    sellPriceXu: 26,
    bowlColor: '#9A3412',
    brothColor: '#FB923C',
    garnishColor: '#FFEDD5',
    desc: 'Vị ngọt thanh từ những tầng nấm san hô giòn mềm.',
  },
  {
    id: 'soup_golden_trumpet',
    name: 'Súp Nấm Kèn Hoàng Kim',
    mushroomId: 'mushroom_golden_trumpet',
    mushroomQty: 1,
    energyGain: 30,
    happinessGain: 12,
    petHappinessGain: 10,
    sellPriceXu: 34,
    bowlColor: '#854D0E',
    brothColor: '#FACC15',
    garnishColor: '#FEF9C3',
    desc: 'Món súp vàng óng hảo hạng nấu từ Nấm Kèn Hoàng Kim quý hiếm.',
  },
  {
    id: 'soup_amethyst_cluster',
    name: 'Súp Nấm Thạch Anh Tím',
    mushroomId: 'mushroom_amethyst_cluster',
    mushroomQty: 1,
    energyGain: 28,
    happinessGain: 12,
    petHappinessGain: 10,
    sellPriceXu: 32,
    bowlColor: '#581C87',
    brothColor: '#C084FC',
    garnishColor: '#F3E8FF',
    desc: 'Hương thơm dịu nhẹ tựa sương mai, cực hợp khẩu vị Rồng Poke.',
  },
  {
    id: 'soup_cave_jelly',
    name: 'Súp Nấm Huỳnh Quang Hang',
    mushroomId: 'mushroom_cave_jelly',
    mushroomQty: 1,
    energyGain: 22,
    happinessGain: 8,
    petHappinessGain: 7,
    sellPriceXu: 20,
    bowlColor: '#155E75',
    brothColor: '#2DD4BF',
    garnishColor: '#ECFEFF',
    desc: 'Nấu từ nấm hang động thanh mát, giúp bé sinh vật tràn đầy năng lượng.',
  },
  {
    id: 'soup_cave_moonbell',
    name: 'Súp Nấm Sứa Ánh Trăng',
    mushroomId: 'mushroom_cave_moonbell',
    mushroomQty: 1,
    energyGain: 32,
    happinessGain: 14,
    petHappinessGain: 12,
    sellPriceXu: 38,
    bowlColor: '#4C1D95',
    brothColor: '#A855F7',
    garnishColor: '#FCE7F3',
    desc: 'Tinh hoa nấm sứa hang sâu lấp lánh ánh trăng, hồi phục cực mạnh.',
  },
];

export function isMushroomSoupId(itemId: string): boolean {
  return itemId.startsWith('soup_');
}

export function getMushroomSoupDef(soupId: string): MushroomSoupDef | undefined {
  return MUSHROOM_SOUP_CATALOG.find((s) => s.id === soupId);
}
