'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorld } from '@/lib/store';
import { pickTarget } from '@/lib/interest';

export default function DriftCamera() {
  const { camera } = useThree();

  const angle = useRef(0);
  const center = useRef(new THREE.Vector3(0, 6, 0));
  const lookAt = useRef(new THREE.Vector3(0, 4, 0));
  const targetCenter = useRef(new THREE.Vector3(0, 6, 0));
  const retargetIn = useRef(0);
  const lastVisited = useRef<string | null>(null);

  useFrame((_, dt) => {
    const dtc = Math.min(dt, 0.05);
    const { worldTime, discoveries, tick, setFocused } = useWorld.getState();

    tick(dtc);

    retargetIn.current -= dtc;
    if (retargetIn.current <= 0) {
      retargetIn.current = 6 + Math.random() * 5;
      const target = pickTarget(discoveries, worldTime, lastVisited.current);
      if (target) {
        targetCenter.current.set(target.position[0], target.position[1] + 6, target.position[2]);
        lastVisited.current = target.id;
        setFocused(target);
      }
    }

    center.current.lerp(targetCenter.current, 1 - Math.pow(0.001, dtc));

    angle.current += dtc * 0.06;
    const t = worldTime;
    const radius = 110 + Math.sin(t * 0.05) * 32 + Math.sin(t * 0.13) * 12;
    const height = 46 + Math.sin(t * 0.08) * 20 + Math.sin(t * 0.21) * 7;
    const wobble = Math.sin(t * 0.17) * 9;

    const desired = new THREE.Vector3(
      center.current.x + Math.cos(angle.current) * radius,
      center.current.y + height,
      center.current.z + Math.sin(angle.current) * radius + wobble
    );

    camera.position.lerp(desired, 1 - Math.pow(0.02, dtc));

    lookAt.current.lerp(center.current, 1 - Math.pow(0.02, dtc));
    camera.lookAt(lookAt.current);
  });

  return null;
}
