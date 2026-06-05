'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TerrainData, SEA_LEVEL } from '@/lib/terrain';
import type { Placement } from '@/lib/ecosystem';
import { useWorld } from '@/lib/store';

const HEIGHT_AMPLITUDE = 36;

interface Props {
  terrain: TerrainData;
  seeds: Placement[];
}

interface Agent {
  x: number;
  z: number;
  heading: number;
  speed: number;
  scale: number;
}

export default function Fauna({ terrain, seeds }: Props) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const agents = useRef<Agent[]>(
    seeds.map((s) => ({
      x: s.x,
      z: s.z,
      heading: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random(),
      scale: s.scale,
    }))
  );

  const count = agents.current.length;

  const sampleWorldHeight = (x: number, z: number) => {
    const u = THREE.MathUtils.clamp(x / terrain.scale + 0.5, 0, 1);
    const v = THREE.MathUtils.clamp(z / terrain.scale + 0.5, 0, 1);
    const gx = Math.floor(u * (terrain.size - 1));
    const gy = Math.floor(v * (terrain.size - 1));
    return terrain.heights[gy * terrain.size + gx];
  };

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const color = new THREE.Color();
    agents.current.forEach((_, i) => {
      mesh.setColorAt(i, color.setHSL(0.07 + Math.random() * 0.08, 0.4, 0.45 + Math.random() * 0.15));
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useFrame((_, dt) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const wind = useWorld.getState().windStrength;
    const dtc = Math.min(dt, 0.05);

    agents.current.forEach((a, i) => {
      a.heading += (Math.random() - 0.5) * (0.6 + wind * 2.0) * dtc;
      const spd = a.speed * (1 + wind * 1.2);

      let nx = a.x + Math.cos(a.heading) * spd * dtc * 6;
      let nz = a.z + Math.sin(a.heading) * spd * dtc * 6;

      const h = sampleWorldHeight(nx, nz);
      const half = terrain.scale * 0.48;
      if (h <= SEA_LEVEL + 0.015 || Math.abs(nx) > half || Math.abs(nz) > half) {
        a.heading += Math.PI * (0.5 + Math.random() * 0.5);
        nx = a.x;
        nz = a.z;
      }
      a.x = nx;
      a.z = nz;

      const groundH = (sampleWorldHeight(a.x, a.z) - SEA_LEVEL) * HEIGHT_AMPLITUDE;
      dummy.position.set(a.x, groundH + a.scale * 0.6, a.z);
      dummy.rotation.set(0, -a.heading + Math.PI / 2, 0);
      dummy.scale.set(a.scale * 0.6, a.scale * 0.6, a.scale * 1.1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (count === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined as any, undefined as any, count]} castShadow>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial vertexColors flatShading roughness={0.9} />
    </instancedMesh>
  );
}
