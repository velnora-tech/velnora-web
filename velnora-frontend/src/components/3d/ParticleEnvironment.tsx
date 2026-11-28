'use client';

import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface StarParticlesProps {
  count?: number;
  universe?: string;
  isLight?: boolean;
}

function StarParticles({ count = 70, universe = 'cosmic', isLight = false }: StarParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const geoRef = useRef<THREE.BufferGeometry>(null);

  // Initialize true 3D spatial field with individual speeds & orbital parameters
  const [positions, colors, speeds, initialData] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const init = new Float32Array(count * 3); // base radius, angle, speed

    // Dynamic stardust palettes tailored for both Daylight and Dark modes
    let palette: THREE.Color[] = [];

    if (isLight) {
      // ☀️ DAYLIGHT MODE PALETTES (Crisp, vibrant, rich pastel & jewel tones)
      if (universe === 'cyberpunk') {
        palette = [
          new THREE.Color('#ec4899'), // Electric Pink
          new THREE.Color('#06b6d4'), // Cyan Turquoise
          new THREE.Color('#d946ef'), // Fuchsia
          new THREE.Color('#3b82f6'), // Sky Blue
        ];
      } else if (universe === 'emerald') {
        palette = [
          new THREE.Color('#059669'), // Deep Jade
          new THREE.Color('#10b981'), // Emerald
          new THREE.Color('#0d9488'), // Teal
          new THREE.Color('#14b8a6'), // Mint
        ];
      } else if (universe === 'solar') {
        palette = [
          new THREE.Color('#d97706'), // Amber Gold
          new THREE.Color('#e11d48'), // Coral Rose
          new THREE.Color('#f59e0b'), // Warm Sun
          new THREE.Color('#7c3aed'), // Amethyst
        ];
      } else if (universe === 'ocean') {
        palette = [
          new THREE.Color('#0284c7'), // Sky Cyan
          new THREE.Color('#2563eb'), // Royal Blue
          new THREE.Color('#06b6d4'), // Turquoise
          new THREE.Color('#4f46e5'), // Deep Indigo
        ];
      } else {
        // Default VELNORA Brand Daylight
        palette = [
          new THREE.Color('#0F4F4B'), // Teal
          new THREE.Color('#14B8A6'), // Turquoise
          new THREE.Color('#8AA9A1'), // Sage
          new THREE.Color('#0A2A2F'), // Deep Teal
        ];
      }
    } else {
      // 🌙 DARK / MIDNIGHT MODE PALETTES (Glowing neon & celestial stardust)
      if (universe === 'cyberpunk') {
        palette = [
          new THREE.Color('#f43f5e'), // Neon Crimson
          new THREE.Color('#06b6d4'), // Neon Turquoise
          new THREE.Color('#ec4899'), // Laser Pink
          new THREE.Color('#14b8a6'), // Electric Teal
        ];
      } else if (universe === 'emerald') {
        palette = [
          new THREE.Color('#10b981'), // Cyber Emerald
          new THREE.Color('#2dd4bf'), // Mint Glow
          new THREE.Color('#34d399'), // Neon Jade
          new THREE.Color('#84cc16'), // Cyber Lime
        ];
      } else if (universe === 'solar') {
        palette = [
          new THREE.Color('#f59e0b'), // Golden Amber
          new THREE.Color('#ec4899'), // Pink Rose
          new THREE.Color('#fbbf24'), // Warm Gold
          new THREE.Color('#a855f7'), // Sunset Purple
        ];
      } else if (universe === 'ocean') {
        palette = [
          new THREE.Color('#38bdf8'), // Electric Sky Blue
          new THREE.Color('#22d3ee'), // Bright Cyan
          new THREE.Color('#818cf8'), // Soft Indigo
          new THREE.Color('#60a5fa'), // Bright Cobalt
        ];
      } else {
        // Default VELNORA Brand Midnight
        palette = [
          new THREE.Color('#14B8A6'), // Turquoise Accent
          new THREE.Color('#2dd4bf'), // Teal Glow
          new THREE.Color('#8AA9A1'), // Sage
          new THREE.Color('#5eead4'), // Bright Turquoise
        ];
      }
    }

    for (let i = 0; i < count; i++) {
      // Cylindrical / spherical 3D volumetric cloud distribution
      const radius = 2.5 + Math.random() * 16;
      const angle = Math.random() * Math.PI * 2;
      const z = -25 + Math.random() * 32;

      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * (radius * 0.75);

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      init[i * 3] = radius;
      init[i * 3 + 1] = angle;
      init[i * 3 + 2] = (Math.random() * 0.5 + 0.5) * (Math.random() > 0.5 ? 1 : -1);

      // Gentle forward drift velocity along Z axis (0.6 to 1.8 units/sec)
      spd[i] = 0.8 + Math.random() * 1.4;

      const color = palette[Math.floor(Math.random() * palette.length)] || palette[0];
      col[i * 3] = color.r;
      col[i * 3 + 1] = color.g;
      col[i * 3 + 2] = color.b;
    }

    return [pos, col, spd, init];
  }, [count, universe, isLight]);

  // True 3D continuous space traversal & parallax simulation
  useFrame((state, delta) => {
    if (!geoRef.current || !pointsRef.current) return;

    const posAttr = geoRef.current.attributes.position as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;

    const time = performance.now() * 0.001;

    // Restrained subtle parallax following user cursor
    pointsRef.current.rotation.y = THREE.MathUtils.lerp(
      pointsRef.current.rotation.y,
      state.pointer.x * 0.08 + time * 0.005,
      0.02
    );
    pointsRef.current.rotation.x = THREE.MathUtils.lerp(
      pointsRef.current.rotation.x,
      -state.pointer.y * 0.06,
      0.02
    );
    pointsRef.current.rotation.z = Math.sin(time * 0.005) * 0.01;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const speed = speeds[i];
      const orbitSpeed = initialData[idx + 2];

      // 1. Slow, gentle ambient drift through space
      posArr[idx + 2] += speed * delta * 0.6;

      // Wrap around seamless infinite depth tunnel
      if (posArr[idx + 2] > 7.5) {
        posArr[idx + 2] = -24.5;
        // Randomize orbital radius on respawn
        const newRadius = 2.5 + Math.random() * 16;
        const newAngle = Math.random() * Math.PI * 2;
        posArr[idx] = Math.cos(newAngle) * newRadius;
        posArr[idx + 1] = Math.sin(newAngle) * (newRadius * 0.75);
      }

      // 2. Slow, graceful 3D orbital drift
      const currentX = posArr[idx];
      const currentY = posArr[idx + 1];
      const ang = Math.atan2(currentY, currentX) + orbitSpeed * 0.02 * delta;
      const dist = Math.sqrt(currentX * currentX + currentY * currentY);

      posArr[idx] = Math.cos(ang) * dist;
      posArr[idx + 1] = Math.sin(ang) * dist;
    }

    posAttr.needsUpdate = true;
  });

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const starSize = isMobile ? (isLight ? 0.18 : 0.15) : (isLight ? 0.095 : 0.08);

  return (
    <points ref={pointsRef}>
      <bufferGeometry ref={geoRef}>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={starSize}
        vertexColors
        transparent
        opacity={isLight ? 0.75 : 0.65}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

interface ParticleEnvProps {
  universe?: string;
  isLight?: boolean;
  atmosphere?: string;
}

export default function ParticleEnvironment({ universe = 'cosmic', isLight = false, atmosphere }: ParticleEnvProps) {
  const activeUniverse = universe || atmosphere || (isLight ? 'solar' : 'cosmic');

  return (
    <div className="absolute inset-0 pointer-events-none z-0">
      <Canvas
        camera={{ position: [0, 0, 12], fov: 60 }}
        dpr={[1, 2]}
        style={{ pointerEvents: 'none' }}
        gl={{ alpha: true, antialias: true }}
      >
        <StarParticles count={360} universe={activeUniverse} isLight={isLight} />
      </Canvas>
    </div>
  );
}
