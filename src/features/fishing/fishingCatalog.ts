export type FishRarity = 'common' | 'rare';

export type RodSkinId = 'wood';
export type BobberSkinId = 'wood_classic';
export type BugNetSkinId = 'wood';

export interface FishDef {
  id: string;
  name: string;
  rarity: FishRarity;
  minWeightKg: number;
  maxWeightKg: number;
  baseXu: number;
  xuPerKg: number;
  pullDurationSec: number;
  shadowScale: number;
  bodyColor: string;
  bellyColor: string;
  finColor: string;
  desc: string;
}

export const FISH_CATALOG: FishDef[] = [
  {
    id: 'fish_cloud_carp',
    name: 'Cá Chép Mây',
    rarity: 'common',
    minWeightKg: 0.85,
    maxWeightKg: 2.65,
    baseXu: 4,
    xuPerKg: 3,
    pullDurationSec: 1.8,
    shadowScale: 1.0,
    bodyColor: '#E8854A',
    bellyColor: '#FFF3E0',
    finColor: '#F6B86C',
    desc: 'Loài cá hiền lành sống quanh dòng suối mát trên Đảo Mây.',
  },
];

export function getFishDef(fishId: string): FishDef {
  return FISH_CATALOG.find((f) => f.id === fishId) ?? FISH_CATALOG[0];
}

export function rollFishCatch(rarityPool: FishRarity[] = ['common']): {
  def: FishDef;
  weightKg: number;
  xuValue: number;
} {
  const candidates = FISH_CATALOG.filter((f) => rarityPool.includes(f.rarity));
  const pool = candidates.length > 0 ? candidates : FISH_CATALOG;
  const def = pool[Math.floor(Math.random() * pool.length)];
  const rawWeight =
    def.minWeightKg + Math.random() * (def.maxWeightKg - def.minWeightKg);
  const weightKg = Math.round(rawWeight * 100) / 100;
  const xuValue = Math.max(
    1,
    Math.round(def.baseXu + weightKg * def.xuPerKg),
  );
  return { def, weightKg, xuValue };
}
