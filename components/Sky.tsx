'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorld } from '@/lib/store';

const HORIZON = [
  new THREE.Color('#f7b267'),
  new THREE.Color('#bfe3f2'),
  new THREE.Color('#f4845f'),
  new THREE.Color('#1b2238'),
];
const ZENITH = [
  new THREE.Color('#6a4e7c'),
  new THREE.Color('#3f7fb0'),
  new THREE.Color('#7a3b6b'),
  new THREE.Color('#070b1a'),
];

function sampleCycle(palette: THREE.Color[], t: number, out: THREE.Color) {
  const n = palette.length;
  const f = (t % 1) * n;
  const i = Math.floor(f);
  const frac = f - i;
  out.copy(palette[i % n]).lerp(palette[(i + 1) % n], frac);
}

export default function Sky() {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const horizon = useMemo(() => new THREE.Color(), []);
  const zenith = useMemo(() => new THREE.Color(), []);

  const uniforms = useMemo(
    () => ({
      uHorizon: { value: new THREE.Color('#f7b267') },
      uZenith: { value: new THREE.Color('#6a4e7c') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.2, 0.4).normalize() },
    }),
    []
  );

  useFrame(() => {
    const t = useWorld.getState().timeOfDay;
    sampleCycle(HORIZON, t, horizon);
    sampleCycle(ZENITH, t, zenith);
    if (matRef.current) {
      matRef.current.uniforms.uHorizon.value.copy(horizon);
      matRef.current.uniforms.uZenith.value.copy(zenith);
      const ang = t * Math.PI * 2 - Math.PI / 2;
      matRef.current.uniforms.uSunDir.value
        .set(Math.cos(ang) * 0.7, Math.sin(ang) * 0.6 + 0.1, 0.4)
        .normalize();
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[600, 32, 32]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        vertexShader={SKY_VERT}
        fragmentShader={SKY_FRAG}
      />
    </mesh>
  );
}

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uSunDir;
  varying vec3 vDir;

  void main() {
    vec3 dir = normalize(vDir);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uHorizon, uZenith, pow(h, 0.8));

    float d = max(dot(dir, normalize(uSunDir)), 0.0);
    float disc = smoothstep(0.9975, 0.999, d);
    float glow = pow(d, 80.0) * 0.6 + pow(d, 8.0) * 0.25;
    col += vec3(1.0, 0.92, 0.78) * (disc + glow);

    gl_FragColor = vec4(col, 1.0);
  }
`;
