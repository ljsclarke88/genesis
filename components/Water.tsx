'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Props {
  scale: number;
}

export default function Water({ scale }: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uChop: { value: 0.35 },
      uShallow: { value: new THREE.Color('#5fb0b7') },
      uDeep: { value: new THREE.Color('#163a55') },
      uSky: { value: new THREE.Color('#ffd9a0') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.4).normalize() },
    }),
    []
  );

  useFrame((_, dt) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += dt;
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[scale * 1.4, scale * 1.4, 160, 160]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        transparent
        vertexShader={VERT}
        fragmentShader={FRAG}
      />
    </mesh>
  );
}

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uChop;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  float wave(vec2 p, vec2 dir, float freq, float speed, float t) {
    return sin(dot(p, dir) * freq + t * speed);
  }

  void main() {
    vec3 pos = position;
    float t = uTime;
    float h = 0.0;
    h += wave(pos.xy, normalize(vec2(1.0, 0.3)), 0.08, 1.2, t);
    h += 0.6 * wave(pos.xy, normalize(vec2(-0.4, 1.0)), 0.13, 1.7, t);
    h += 0.35 * wave(pos.xy, normalize(vec2(0.7, -0.6)), 0.22, 2.3, t);
    pos.z += h * uChop;

    float eps = 1.0;
    float hx = wave(pos.xy + vec2(eps, 0.0), normalize(vec2(1.0, 0.3)), 0.08, 1.2, t);
    float hy = wave(pos.xy + vec2(0.0, eps), normalize(vec2(-0.4, 1.0)), 0.13, 1.7, t);
    vNormal = normalize(vec3(-(hx) * uChop, 1.0, -(hy) * uChop));

    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uSky;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fres = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 3.0);

    vec3 base = mix(uDeep, uShallow, clamp(fres * 1.6, 0.0, 1.0));
    vec3 col = mix(base, uSky, fres * 0.7);

    vec3 halfV = normalize(uSunDir + viewDir);
    float spec = pow(max(dot(vNormal, halfV), 0.0), 80.0);
    float sparkle = spec * (0.6 + 0.4 * sin(uTime * 6.0 + vWorldPos.x * 0.4));
    col += uSky * sparkle * 1.2;

    float alpha = 0.72 + fres * 0.25;
    gl_FragColor = vec4(col, alpha);
  }
`;
