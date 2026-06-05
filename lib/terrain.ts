import { createNoise2D } from 'simplex-noise';

export const SEA_LEVEL = 0.42;

export interface TerrainData {
  size: number;
  scale: number;
  heights: Float32Array;
  moisture: Float32Array;
  seed: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fbm(
  noise: (x: number, y: number) => number,
  x: number,
  y: number,
  octaves: number,
  lacunarity: number,
  gain: number
) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x * freq, y * freq);
    norm += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return sum / norm;
}

export function generateTerrain(seed: number, size = 192, scale = 200): TerrainData {
  const rand = mulberry32(seed);
  const elevNoise = createNoise2D(rand);
  const moistNoise = createNoise2D(rand);
  const warpNoise = createNoise2D(rand);

  const heights = new Float32Array(size * size);
  const moisture = new Float32Array(size * size);

  const falloff = (nx: number, ny: number) => {
    const d = Math.max(Math.abs(nx), Math.abs(ny));
    const e = Math.pow(d, 3.0);
    return 1 - Math.min(1, e * 1.15);
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;

      const wx = nx + 0.25 * warpNoise(nx * 1.5, ny * 1.5);
      const wy = ny + 0.25 * warpNoise(nx * 1.5 + 5.2, ny * 1.5 + 1.3);

      let h = fbm(elevNoise, wx * 1.8, wy * 1.8, 6, 2.0, 0.5);
      h = (h + 1) / 2;
      h *= falloff(nx, ny);
      h = Math.pow(h, 1.25);

      heights[i] = h;

      let m = fbm(moistNoise, wx * 2.4 + 11, wy * 2.4 - 7, 4, 2.0, 0.55);
      m = (m + 1) / 2;
      const lowlandBias = 1 - Math.min(1, Math.max(0, (h - SEA_LEVEL) / 0.4));
      moisture[i] = Math.min(1, m * 0.65 + lowlandBias * 0.45);
    }
  }

  return { size, scale, heights, moisture, seed };
}

export function sampleHeight(t: TerrainData, u: number, v: number): number {
  const x = Math.min(t.size - 1, Math.max(0, Math.floor(u * (t.size - 1))));
  const y = Math.min(t.size - 1, Math.max(0, Math.floor(v * (t.size - 1))));
  return t.heights[y * t.size + x];
}
