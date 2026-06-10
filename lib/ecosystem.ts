import { TerrainData, SEA_LEVEL } from './terrain';
import { mythicName } from './codex';
import type { Discovery } from './store';

export interface Placement {
  x: number;
  z: number;
  y: number;
  scale: number;
  kind: number;
}

const HEIGHT_AMPLITUDE = 36;

export function worldHeight(t: TerrainData, gx: number, gy: number): number {
  const h = t.heights[gy * t.size + gx];
  return (h - SEA_LEVEL) * HEIGHT_AMPLITUDE;
}

export function gridToWorld(t: TerrainData, gx: number, gy: number): [number, number] {
  const x = (gx / (t.size - 1) - 0.5) * t.scale;
  const z = (gy / (t.size - 1) - 0.5) * t.scale;
  return [x, z];
}

export function placeFlora(t: TerrainData, max = 4000): Placement[] {
  const out: Placement[] = [];
  let s = (t.seed ^ 0x9e3779b9) >>> 0;
  const rnd = () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };

  const tries = max * 4;
  for (let n = 0; n < tries && out.length < max; n++) {
    const gx = 1 + Math.floor(rnd() * (t.size - 2));
    const gy = 1 + Math.floor(rnd() * (t.size - 2));
    const i = gy * t.size + gx;
    const h = t.heights[i];
    const m = t.moisture[i];

    if (h <= SEA_LEVEL + 0.01) continue;
    const elevAbove = h - SEA_LEVEL;
    if (elevAbove > 0.34) continue;

    const slope =
      Math.abs(h - t.heights[i - 1]) +
      Math.abs(h - t.heights[i + 1]) +
      Math.abs(h - t.heights[i - t.size]) +
      Math.abs(h - t.heights[i + t.size]);
    if (slope > 0.08) continue;

    const lushness = m * (1 - Math.min(1, elevAbove / 0.34));
    if (rnd() > lushness * 1.3) continue;

    const [wx, wz] = gridToWorld(t, gx, gy);
    out.push({
      x: wx,
      z: wz,
      y: (h - SEA_LEVEL) * HEIGHT_AMPLITUDE,
      scale: 0.6 + lushness * 1.4 + rnd() * 0.5,
      kind: m > 0.6 ? 0 : 1,
    });
  }
  return out;
}

export function placeFaunaSeeds(t: TerrainData, count = 24): Placement[] {
  const out: Placement[] = [];
  let s = (t.seed ^ 0x85ebca6b) >>> 0;
  const rnd = () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  let guard = 0;
  while (out.length < count && guard++ < count * 200) {
    const gx = 1 + Math.floor(rnd() * (t.size - 2));
    const gy = 1 + Math.floor(rnd() * (t.size - 2));
    const h = t.heights[gy * t.size + gx];
    const m = t.moisture[gy * t.size + gx];
    if (h <= SEA_LEVEL + 0.02 || h > SEA_LEVEL + 0.2) continue;
    if (m < 0.45) continue;
    const [wx, wz] = gridToWorld(t, gx, gy);
    out.push({
      x: wx,
      z: wz,
      y: (h - SEA_LEVEL) * HEIGHT_AMPLITUDE,
      scale: 0.8 + rnd() * 0.6,
      kind: Math.floor(rnd() * 3),
    });
  }
  return out;
}

export function detectFeatures(t: TerrainData, flora: Placement[]): Discovery[] {
  const found: Discovery[] = [];
  let s = (t.seed ^ 0xc2b2ae35) >>> 0;
  const rnd = () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };

  const step = 6;
  const peaks: Array<[number, number, number]> = [];
  for (let gy = step; gy < t.size - step; gy += step) {
    for (let gx = step; gx < t.size - step; gx += step) {
      const i = gy * t.size + gx;
      const h = t.heights[i];
      if (h < SEA_LEVEL + 0.28) continue;
      let isMax = true;
      for (let oy = -step; oy <= step && isMax; oy += step) {
        for (let ox = -step; ox <= step; ox += step) {
          if (ox === 0 && oy === 0) continue;
          if (t.heights[(gy + oy) * t.size + (gx + ox)] > h) {
            isMax = false;
            break;
          }
        }
      }
      if (isMax) peaks.push([gx, gy, h]);
    }
  }
  peaks.sort((a, b) => b[2] - a[2]);
  for (const [gx, gy] of peaks.slice(0, 5)) {
    const [wx, wz] = gridToWorld(t, gx, gy);
    found.push({
      id: `peak-${gx}-${gy}`,
      kind: 'peak',
      name: mythicName('peak', rnd),
      position: [wx, worldHeight(t, gx, gy), wz],
      bornAt: 0,
    });
  }

  const buckets = new Map<string, { x: number; z: number; n: number }>();
  const cell = t.scale / 8;
  for (const f of flora) {
    const key = `${Math.round(f.x / cell)}_${Math.round(f.z / cell)}`;
    const b = buckets.get(key) ?? { x: 0, z: 0, n: 0 };
    b.x += f.x; b.z += f.z; b.n += 1;
    buckets.set(key, b);
  }
  const dense = [...buckets.values()].filter((b) => b.n > 60).sort((a, b) => b.n - a.n);
  for (const b of dense.slice(0, 5)) {
    found.push({
      id: `forest-${Math.round(b.x)}-${Math.round(b.z)}`,
      kind: 'forest',
      name: mythicName('forest', rnd),
      position: [b.x / b.n, 4, b.z / b.n],
      bornAt: 0,
    });
  }

  return found;
}
