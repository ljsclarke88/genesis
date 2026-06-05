import type { Discovery } from './store';

const RARITY: Record<Discovery['kind'], number> = {
  lineage: 1.0,
  burn: 0.9,
  river: 0.7,
  lake: 0.6,
  forest: 0.5,
  peak: 0.45,
};

export function scoreDiscovery(d: Discovery, worldTime: number, lastVisitedId: string | null): number {
  const age = Math.max(0, worldTime - d.bornAt);
  const recency = Math.exp(-age / 25);
  const rarity = RARITY[d.kind] ?? 0.4;
  const whim = 0.15 * pseudoRandom(d.id + Math.floor(worldTime / 8));
  const cooldown = d.id === lastVisitedId ? -0.6 : 0;
  return rarity * 0.5 + recency * 0.9 + whim + cooldown;
}

export function pickTarget(
  discoveries: Discovery[],
  worldTime: number,
  lastVisitedId: string | null
): Discovery | null {
  if (discoveries.length === 0) return null;
  let best: Discovery | null = null;
  let bestScore = -Infinity;
  for (const d of discoveries) {
    const sc = scoreDiscovery(d, worldTime, lastVisitedId);
    if (sc > bestScore) {
      bestScore = sc;
      best = d;
    }
  }
  return best;
}

function pseudoRandom(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}
