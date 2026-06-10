'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { generateTerrain } from '@/lib/terrain';
import { erode } from '@/lib/erosion';
import { placeFlora, placeFaunaSeeds, detectFeatures } from '@/lib/ecosystem';
import { useWorld } from '@/lib/store';

import Sky from './Sky';
import Terrain from './Terrain';
import Water from './Water';
import Flora from './Flora';
import Fauna from './Fauna';
import DriftCamera from './DriftCamera';

export default function World() {
  const seed = useWorld((s) => s.seed);
  const addDiscovery = useWorld((s) => s.addDiscovery);

  const world = useMemo(() => {
    const terrain = generateTerrain(seed, 256, 320);
    erode(terrain, { droplets: 90000 });
    const flora = placeFlora(terrain, 8000);
    const faunaSeeds = placeFaunaSeeds(terrain, 55);
    const features = detectFeatures(terrain, flora);
    return { terrain, flora, faunaSeeds, features };
  }, [seed]);

  useEffect(() => {
    world.features.forEach((f) => addDiscovery(f));
  }, [world, addDiscovery]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [110, 65, 110], fov: 50, near: 0.5, far: 2200 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
    >
      <color attach="background" args={['#f3c08a']} />
      <fog attach="fog" args={['#f3c08a', 160, 750]} />

      <directionalLight
        position={[120, 90, 60]}
        intensity={2.1}
        color={'#ffe2b0'}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={500}
        shadow-camera-left={-220}
        shadow-camera-right={220}
        shadow-camera-top={220}
        shadow-camera-bottom={-220}
        shadow-bias={-0.0004}
      />
      <hemisphereLight args={['#bfe0ff', '#3a2e25', 0.55]} />
      <ambientLight intensity={0.15} />

      <Sky />
      <Terrain terrain={world.terrain} />
      <Water scale={world.terrain.scale} />
      <Flora placements={world.flora} />
      <Fauna terrain={world.terrain} seeds={world.faunaSeeds} />
      <Motes scale={world.terrain.scale} />

      <DriftCamera />
    </Canvas>
  );
}

function Motes({ scale }: { scale: number }) {
  const ref = useRef<THREE.Points>(null);
  const COUNT = 400;

  const positions = useMemo(() => {
    const arr = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      arr[i * 3] = (Math.random() - 0.5) * scale;
      arr[i * 3 + 1] = Math.random() * 50 + 2;
      arr[i * 3 + 2] = (Math.random() - 0.5) * scale;
    }
    return arr;
  }, [scale]);

  useFrame((_, dt) => {
    if (!ref.current) return;
    const wind = useWorld.getState().windStrength;
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    const a = pos.array as Float32Array;
    for (let i = 0; i < COUNT; i++) {
      a[i * 3] += (0.4 + wind) * dt * 4;
      a[i * 3 + 1] += Math.sin(i + performance.now() * 0.0003) * dt * 2;
      if (a[i * 3] > scale / 2) a[i * 3] = -scale / 2;
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.6} color={'#fff3d6'} transparent opacity={0.5} sizeAttenuation depthWrite={false} />
    </points>
  );
}
