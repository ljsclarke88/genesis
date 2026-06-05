'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { TerrainData, SEA_LEVEL } from '@/lib/terrain';

const HEIGHT_AMPLITUDE = 36;

interface Props {
  terrain: TerrainData;
}

export default function Terrain({ terrain }: Props) {
  const geometry = useMemo(() => buildGeometry(terrain), [terrain]);

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        vertexColors
        flatShading
        roughness={0.95}
        metalness={0.0}
        envMapIntensity={0.4}
      />
    </mesh>
  );
}

function buildGeometry(t: TerrainData): THREE.BufferGeometry {
  const { size, scale, heights, moisture } = t;
  const seg = size - 1;
  const quads = seg * seg;
  const verts = quads * 6;

  const positions = new Float32Array(verts * 3);
  const colors = new Float32Array(verts * 3);

  const wx = (gx: number) => (gx / seg - 0.5) * scale;
  const wz = (gy: number) => (gy / seg - 0.5) * scale;
  const wy = (h: number) => (h - SEA_LEVEL) * HEIGHT_AMPLITUDE;

  const color = new THREE.Color();
  let p = 0;
  let c = 0;

  const slopeAt = (gx: number, gy: number, h: number) => {
    const xl = heights[gy * size + Math.max(0, gx - 1)];
    const xr = heights[gy * size + Math.min(size - 1, gx + 1)];
    const yt = heights[Math.max(0, gy - 1) * size + gx];
    const yb = heights[Math.min(size - 1, gy + 1) * size + gx];
    return Math.abs(h - xl) + Math.abs(h - xr) + Math.abs(h - yt) + Math.abs(h - yb);
  };

  const emit = (gx: number, gy: number) => {
    const i = gy * size + gx;
    const h = heights[i];
    positions[p++] = wx(gx);
    positions[p++] = wy(h);
    positions[p++] = wz(gy);
    biomeColor(h, moisture[i], slopeAt(gx, gy, h), color);
    colors[c++] = color.r;
    colors[c++] = color.g;
    colors[c++] = color.b;
  };

  for (let gy = 0; gy < seg; gy++) {
    for (let gx = 0; gx < seg; gx++) {
      emit(gx, gy);
      emit(gx, gy + 1);
      emit(gx + 1, gy);
      emit(gx + 1, gy);
      emit(gx, gy + 1);
      emit(gx + 1, gy + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const C = {
  deep: new THREE.Color('#2c4a52'),
  sand: new THREE.Color('#cba16b'),
  grass: new THREE.Color('#5f7a43'),
  forest: new THREE.Color('#36502f'),
  dry: new THREE.Color('#8a8054'),
  rock: new THREE.Color('#6c6661'),
  snow: new THREE.Color('#e9e4dc'),
};

function biomeColor(h: number, moisture: number, slope: number, out: THREE.Color) {
  const t = Math.min(1, Math.max(0, (h - SEA_LEVEL) / (1 - SEA_LEVEL)));

  if (h <= SEA_LEVEL) {
    const depth = Math.min(1, (SEA_LEVEL - h) / 0.2);
    out.copy(C.deep).lerp(C.sand, 1 - depth);
    return;
  }
  if (t < 0.05) {
    out.copy(C.sand);
  } else if (t > 0.82) {
    out.copy(C.rock).lerp(C.snow, Math.min(1, (t - 0.82) / 0.18));
  } else if (slope > 0.10) {
    out.copy(C.rock);
  } else {
    const green = C.grass.clone().lerp(C.forest, Math.min(1, moisture * 1.2));
    out.copy(green).lerp(C.dry, Math.max(0, 0.5 - moisture) * 1.4);
  }

  const jitter = (hash2(h, moisture) - 0.5) * 0.06;
  out.offsetHSL(0, 0, jitter);
}

function hash2(a: number, b: number) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
