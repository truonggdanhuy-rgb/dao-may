export type CharacterSpecies = 'dog' | 'rabbit';

export type ActionType = 'idle' | 'walk' | 'run' | 'jump' | 'wave' | 'sit' | 'cheer';

export type CameraPreset = 'animal-crossing' | 'closeup' | 'overview';

export type TopOption =
  | 'explorer-vest'
  | 'cozy-sweater'
  | 'garden-overalls'
  | 'forest-hoodie';

export type BottomOption = 'adventure-shorts' | 'pleated-skirt' | 'comfy-pants';

export type SetOption = 'none' | 'office-female' | 'office-male';

export type ShoesOption = 'none' | 'office-female' | 'office-male';

export type HatOption = 'none' | 'pot-hat' | 'straw-hat' | 'beret';

export type PropOption =
  | 'none'
  | 'wooden-stick'
  | 'leaf-umbrella'
  | 'explorer-pack'
  | 'pastel-parasol'
  | 'star-lantern';

export type MountTier = 'A';

export type MountOption = 'none' | 'roller-skates' | 'dragon-poke';

export interface OutfitConfig {
  furColor: string;
  secondaryFurColor: string;
  top: TopOption;
  topColor: string;
  bottom: BottomOption;
  bottomColor: string;
  set?: SetOption;
  shoes?: ShoesOption;
  hat: HatOption;
  prop: PropOption;
  mount: MountOption;
}

export interface CharacterPresetInfo {
  id: CharacterSpecies;
  name: string;
  subtitle: string;
  defaultOutfit: OutfitConfig;
  furSwatches: { label: string; primary: string; secondary: string }[];
}

export const CHARACTER_PRESETS: Record<CharacterSpecies, CharacterPresetInfo> = {
  dog: {
    id: 'dog',
    name: 'Cún Nâu',
    subtitle: 'Lấy cảm hứng từ chú chó trong Lil Gator Game',
    defaultOutfit: {
      furColor: '#8B5A3C',
      secondaryFurColor: '#EBD3B8',
      top: 'explorer-vest',
      topColor: '#16A39A',
      bottom: 'adventure-shorts',
      bottomColor: '#5C4033',
      set: 'none',
      shoes: 'none',
      hat: 'none',
      prop: 'none',
      mount: 'none',
    },
    furSwatches: [
      { label: 'Nâu Ca Cao', primary: '#8B5A3C', secondary: '#EBD3B8' },
      { label: 'Vàng Shiba', primary: '#D98E45', secondary: '#FFF1DC' },
      { label: 'Kem Sữa', primary: '#D8BFA3', secondary: '#FFF9F0' },
      { label: 'Xám Tro', primary: '#6E747E', secondary: '#E5E8EC' },
    ],
  },
  rabbit: {
    id: 'rabbit',
    name: 'Thỏ Trắng',
    subtitle: 'Tai dài biểu cảm, dáng chibi dễ phối váy áo',
    defaultOutfit: {
      furColor: '#FFF9F4',
      secondaryFurColor: '#FFB8C6',
      top: 'explorer-vest',
      topColor: '#F08A82',
      bottom: 'adventure-shorts',
      bottomColor: '#6E8EC9',
      set: 'none',
      shoes: 'none',
      hat: 'none',
      prop: 'none',
      mount: 'none',
    },
    furSwatches: [
      { label: 'Trắng Sữa', primary: '#FFF8F2', secondary: '#FFB6C1' },
      { label: 'Hồng Phấn', primary: '#F9DCE2', secondary: '#F29BB2' },
      { label: 'Bơ Nhạt', primary: '#F5E5C0', secondary: '#F3B4B8' },
      { label: 'Nâu Nhạt', primary: '#C69F80', secondary: '#F7C6CA' },
    ],
  },
};

export const ACTION_OPTIONS: { id: ActionType; label: string }[] = [
  { id: 'wave', label: 'Vẫy tay' },
  { id: 'sit', label: 'Ngồi nghỉ' },
  { id: 'jump', label: 'Nhảy bật' },
  { id: 'cheer', label: 'Ăn mừng' },
];

export const TOP_OPTIONS: { id: TopOption; label: string }[] = [
  { id: 'explorer-vest', label: 'Ghi-lê' },
  { id: 'cozy-sweater', label: 'Áo len' },
  { id: 'garden-overalls', label: 'Áo yếm' },
  { id: 'forest-hoodie', label: 'Hoodie' },
];

export const TOP_COLOR_SWATCHES: { label: string; color: string }[] = [
  { label: 'Ngọc Lam', color: '#16A39A' },
  { label: 'Cam Đào', color: '#EA7B58' },
  { label: 'Vàng Mù Tạt', color: '#E3A735' },
  { label: 'Xanh Rêu', color: '#58945F' },
  { label: 'Tím Oải Hương', color: '#8C74C4' },
  { label: 'Đỏ Dâu', color: '#D9535A' },
];

export const BOTTOM_OPTIONS: { id: BottomOption; label: string }[] = [
  { id: 'adventure-shorts', label: 'Quần short' },
  { id: 'pleated-skirt', label: 'Váy xòe' },
  { id: 'comfy-pants', label: 'Quần dài' },
];

export const BOTTOM_COLOR_SWATCHES: { label: string; color: string }[] = [
  { label: 'Nâu Đất', color: '#5C4033' },
  { label: 'Xanh Denim', color: '#537BB8' },
  { label: 'Be Sáng', color: '#CBB89D' },
  { label: 'Rêu Đậm', color: '#3E5F47' },
  { label: 'Đỏ Đô', color: '#9E424A' },
];

export const SET_OPTIONS: { id: SetOption; label: string; desc: string }[] = [
  { id: 'none', label: 'Đồ lẻ', desc: 'Phối áo & quần rời' },
  { id: 'office-female', label: 'Công Sở Nữ', desc: 'Sơ mi trắng thắt nơ & chân váy' },
  { id: 'office-male', label: 'Công Sở Nam', desc: 'Sơ mi trắng cà vạt & quần đen dài' },
];

export const SHOES_OPTIONS: { id: ShoesOption; label: string; desc: string }[] = [
  { id: 'none', label: 'Giày Cơ Bản', desc: 'Giày mặc định theo nhân vật' },
  { id: 'office-female', label: 'Giày Công Sở Nữ', desc: 'Giày quai mảnh thanh lịch & tất trắng' },
  { id: 'office-male', label: 'Giày Công Sở Nam', desc: 'Giày tây đen lịch lãm & tất trắng' },
];

export const HAT_OPTIONS: { id: HatOption; label: string }[] = [
  { id: 'none', label: 'Không mũ' },
  { id: 'pot-hat', label: 'Mũ Nồi Đất' },
  { id: 'straw-hat', label: 'Mũ Rơm' },
  { id: 'beret', label: 'Mũ Beret' },
];

export const PROP_OPTIONS: { id: PropOption; label: string }[] = [
  { id: 'none', label: 'Tay không' },
  { id: 'wooden-stick', label: 'Gậy Gỗ' },
  { id: 'leaf-umbrella', label: 'Ô Lá Xanh' },
  { id: 'explorer-pack', label: 'Ba Lô' },
  { id: 'pastel-parasol', label: 'Ô Dù Hoa' },
  { id: 'star-lantern', label: 'Đèn Lồng Sao' },
];

export const MOUNT_OPTIONS: {
  id: MountOption;
  label: string;
  tier?: MountTier;
}[] = [
  { id: 'none', label: 'Đi bộ' },
  { id: 'roller-skates', label: 'Bánh xe patin', tier: 'A' },
  { id: 'dragon-poke', label: 'Rồng Poke (Cấp 3)', tier: 'A' },
];

export const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'animal-crossing', label: 'Animal Crossing' },
  { id: 'overview', label: 'Toàn cảnh đảo' },
  { id: 'closeup', label: 'Cận mặt' },
];
