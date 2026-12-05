export type TerraformPathKind = 'dirt' | 'cobble' | 'sakura';
export type TerraformBrushTool = TerraformPathKind | 'erase';

export type BridgeStyleId =
  | 'classic'
  | 'sakura_torii'
  | 'bamboo'
  | 'pastel_blossom';

export interface TerraformPathSpec {
  id: TerraformPathKind;
  name: string;
  shortName: string;
  desc: string;
  color: string;
  accentColor: string;
  costXu: number;
}

export const TERRAFORM_PATH_SPECS: TerraformPathSpec[] = [
  {
    id: 'dirt',
    name: 'Đường Đất Nện',
    shortName: 'Đường đất',
    desc: 'Lối mòn đất nâu ấm áp, viền sỏi tự nhiên',
    color: '#D59C63',
    accentColor: '#9D6B3B',
    costXu: 0,
  },
  {
    id: 'cobble',
    name: 'Đường Đá Cuội',
    shortName: 'Đá cuội',
    desc: 'Lát đá cuội tròn xoe nhiều sắc độ cổ điển',
    color: '#9BA5B4',
    accentColor: '#64748B',
    costXu: 0,
  },
  {
    id: 'sakura',
    name: 'Đường Hoa Anh Đào',
    shortName: 'Hoa đào',
    desc: 'Phiến đá kem hồng rắc cánh hoa anh đào nở rộ',
    color: '#F472B6',
    accentColor: '#DB2777',
    costXu: 0,
  },
];

export interface BridgeStyleSpec {
  id: BridgeStyleId;
  name: string;
  shortName: string;
  desc: string;
  plankPrimary: string;
  plankSecondary: string;
  railColor: string;
  capColor: string;
  accentColor: string;
}

export const BRIDGE_STYLE_SPECS: BridgeStyleSpec[] = [
  {
    id: 'classic',
    name: 'Cầu Gỗ Sồi Cổ Điển',
    shortName: 'Gỗ sồi',
    desc: 'Mẫu cầu gỗ cong truyền thống ấm cúng',
    plankPrimary: '#C5874F',
    plankSecondary: '#B67943',
    railColor: '#9C6438',
    capColor: '#EAD09B',
    accentColor: '#B87A4B',
  },
  {
    id: 'sakura_torii',
    name: 'Cầu Đỏ Nhật Bản',
    shortName: 'Cầu đỏ',
    desc: 'Lan can sơn son đỏ thắm, trụ đồng vàng & mái vòm cổng Torii',
    plankPrimary: '#C95A42',
    plankSecondary: '#B24934',
    railColor: '#9E2A22',
    capColor: '#F3C759',
    accentColor: '#C53030',
  },
  {
    id: 'bamboo',
    name: 'Cầu Tre Trúc Xanh',
    shortName: 'Cầu tre',
    desc: 'Ghép từ thân tre trúc mộc mạc, dây lạt buộc & đèn lồng trúc',
    plankPrimary: '#A3BE67',
    plankSecondary: '#8BA852',
    railColor: '#5B8F41',
    capColor: '#E5D399',
    accentColor: '#4F8A3D',
  },
  {
    id: 'pastel_blossom',
    name: 'Cầu Hoa Anh Đào Pastel',
    shortName: 'Cầu đào',
    desc: 'Gỗ kem hồng dịu dàng đính bồn hoa anh đào hai bên thành cầu',
    plankPrimary: '#F2C6D4',
    plankSecondary: '#E7B0C3',
    railColor: '#D67FA2',
    capColor: '#FFF5F8',
    accentColor: '#EC4899',
  },
];

export function getBridgeStyleSpec(id: string | null | undefined): BridgeStyleSpec {
  return BRIDGE_STYLE_SPECS.find((b) => b.id === id) ?? BRIDGE_STYLE_SPECS[0];
}

export function isBridgeStyleId(val: unknown): val is BridgeStyleId {
  return (
    val === 'classic' ||
    val === 'sakura_torii' ||
    val === 'bamboo' ||
    val === 'pastel_blossom'
  );
}

export function isTerraformPathKind(val: unknown): val is TerraformPathKind {
  return val === 'dirt' || val === 'cobble' || val === 'sakura';
}

export function encodeTerraformKey(gx: number, gz: number): string {
  return `${Math.round(gx)},${Math.round(gz)}`;
}

export function decodeTerraformKey(key: string): [number, number] | null {
  const parts = key.split(',');
  if (parts.length !== 2) return null;
  const gx = Number(parts[0]);
  const gz = Number(parts[1]);
  if (!Number.isFinite(gx) || !Number.isFinite(gz)) return null;
  return [Math.round(gx), Math.round(gz)];
}
