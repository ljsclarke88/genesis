import type { TerrainData } from './terrain';

interface ErosionParams {
  droplets: number;
  inertia: number;
  capacityFactor: number;
  deposition: number;
  erosion: number;
  evaporation: number;
  gravity: number;
  maxLifetime: number;
}

const DEFAULTS: ErosionParams = {
  droplets: 60000,
  inertia: 0.05,
  capacityFactor: 4,
  deposition: 0.3,
  erosion: 0.3,
  evaporation: 0.02,
  gravity: 4,
  maxLifetime: 30,
};

function bilinear(h: Float32Array, size: number, x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(size - 1, x0 + 1);
  const y1 = Math.min(size - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const i = (yy: number, xx: number) => h[yy * size + xx];
  const top = i(y0, x0) * (1 - fx) + i(y0, x1) * fx;
  const bot = i(y1, x0) * (1 - fx) + i(y1, x1) * fx;
  return top * (1 - fy) + bot * fy;
}

function heightAndGradient(h: Float32Array, size: number, x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(size - 1, x0 + 1);
  const y1 = Math.min(size - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const nw = h[y0 * size + x0];
  const ne = h[y0 * size + x1];
  const sw = h[y1 * size + x0];
  const se = h[y1 * size + x1];
  const gradX = (ne - nw) * (1 - fy) + (se - sw) * fy;
  const gradY = (sw - nw) * (1 - fx) + (se - ne) * fx;
  const height = bilinear(h, size, x, y);
  return { height, gradX, gradY };
}

export function erode(terrain: TerrainData, overrides: Partial<ErosionParams> = {}): TerrainData {
  const p = { ...DEFAULTS, ...overrides };
  const { size } = terrain;
  const h = terrain.heights;

  let s = (terrain.seed * 2654435761) >>> 0;
  const rnd = () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };

  for (let d = 0; d < p.droplets; d++) {
    let x = rnd() * (size - 1);
    let y = rnd() * (size - 1);
    let dx = 0;
    let dy = 0;
    let speed = 1;
    let water = 1;
    let sediment = 0;

    for (let life = 0; life < p.maxLifetime; life++) {
      const node = heightAndGradient(h, size, x, y);

      dx = dx * p.inertia - node.gradX * (1 - p.inertia);
      dy = dy * p.inertia - node.gradY * (1 - p.inertia);
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;

      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= size - 1 || ny < 0 || ny >= size - 1) break;

      const newHeight = bilinear(h, size, nx, ny);
      const deltaH = newHeight - node.height;

      const capacity = Math.max(-deltaH, 0.01) * speed * water * p.capacityFactor;

      if (sediment > capacity || deltaH > 0) {
        const amount = deltaH > 0
          ? Math.min(deltaH, sediment)
          : (sediment - capacity) * p.deposition;
        deposit(h, size, x, y, amount);
        sediment -= amount;
      } else {
        const amount = Math.min((capacity - sediment) * p.erosion, -deltaH);
        erodeAt(h, size, x, y, amount);
        sediment += amount;
      }

      speed = Math.sqrt(Math.max(0, speed * speed + deltaH * -p.gravity));
      water *= 1 - p.evaporation;
      x = nx;
      y = ny;
      if (water < 0.01) break;
    }
  }

  return terrain;
}

function deposit(h: Float32Array, size: number, x: number, y: number, amount: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const set = (xx: number, yy: number, w: number) => {
    if (xx < 0 || yy < 0 || xx >= size || yy >= size) return;
    h[yy * size + xx] += amount * w;
  };
  set(x0, y0, (1 - fx) * (1 - fy));
  set(x0 + 1, y0, fx * (1 - fy));
  set(x0, y0 + 1, (1 - fx) * fy);
  set(x0 + 1, y0 + 1, fx * fy);
}

function erodeAt(h: Float32Array, size: number, x: number, y: number, amount: number) {
  const radius = 2;
  const cx = Math.round(x);
  const cy = Math.round(y);
  let total = 0;
  const cells: Array<[number, number, number]> = [];
  for (let oy = -radius; oy <= radius; oy++) {
    for (let ox = -radius; ox <= radius; ox++) {
      const xx = cx + ox;
      const yy = cy + oy;
      if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
      const w = Math.max(0, radius - Math.hypot(ox, oy));
      if (w > 0) {
        cells.push([xx, yy, w]);
        total += w;
      }
    }
  }
  if (total === 0) return;
  for (const [xx, yy, w] of cells) {
    h[yy * size + xx] -= amount * (w / total);
  }
}
