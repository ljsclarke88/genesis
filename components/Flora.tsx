'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Placement } from '@/lib/ecosystem';
import { useWorld } from '@/lib/store';

interface Props {
  placements: Placement[];
}

export default function Flora({ placements }: Props) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const windUniform = useRef({ value: 0 });
  const timeUniform = useRef({ value: 0 });

  const count = placements.length;

  const canopyMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = timeUniform.current;
      shader.uniforms.uWind = windUniform.current;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           uniform float uWind;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float swayAmt = max(transformed.y, 0.0) * 0.18 * (0.3 + uWind);
           float phase = instanceMatrix[3][0] * 0.5 + instanceMatrix[3][2] * 0.5;
           transformed.x += sin(uTime * 1.6 + phase) * swayAmt;
           transformed.z += cos(uTime * 1.3 + phase) * swayAmt;`
        );
    };
    return mat;
  }, []);

  useLayoutEffect(() => {
    const trunk = trunkRef.current;
    const canopy = canopyRef.current;
    if (!trunk || !canopy) return;

    const dummy = new THREE.Object3D();
    const cBroad = new THREE.Color('#4a6b34');
    const cConifer = new THREE.Color('#2f4a35');
    const tColor = new THREE.Color('#5b4632');
    const tmp = new THREE.Color();

    placements.forEach((p, i) => {
      const s = p.scale;
      dummy.position.set(p.x, p.y + s * 0.6, p.z);
      dummy.scale.set(s * 0.18, s * 1.2, s * 0.18);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      trunk.setMatrixAt(i, dummy.matrix);
      trunk.setColorAt(i, tColor);

      dummy.position.set(p.x, p.y + s * 1.7, p.z);
      const cs = s * (1.0 + (hash(i) - 0.5) * 0.3);
      dummy.scale.set(cs, cs * 1.4, cs);
      dummy.rotation.set(0, hash(i) * Math.PI, 0);
      dummy.updateMatrix();
      canopy.setMatrixAt(i, dummy.matrix);
      tmp.copy(p.kind === 0 ? cBroad : cConifer).offsetHSL(0, 0, (hash(i + 7) - 0.5) * 0.12);
      canopy.setColorAt(i, tmp);
    });

    trunk.instanceMatrix.needsUpdate = true;
    canopy.instanceMatrix.needsUpdate = true;
    if (trunk.instanceColor) trunk.instanceColor.needsUpdate = true;
    if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
  }, [placements]);

  useFrame((_, dt) => {
    timeUniform.current.value += dt;
    windUniform.current.value = useWorld.getState().windStrength;
  });

  if (count === 0) return null;

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined as any, undefined as any, count]} castShadow>
        <cylinderGeometry args={[0.5, 0.7, 1, 5]} />
        <meshStandardMaterial vertexColors flatShading roughness={1} />
      </instancedMesh>
      <instancedMesh
        ref={canopyRef}
        args={[undefined as any, undefined as any, count]}
        castShadow
        material={canopyMat}
      >
        <coneGeometry args={[1, 2, 6]} />
      </instancedMesh>
    </group>
  );
}

function hash(i: number) {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}
