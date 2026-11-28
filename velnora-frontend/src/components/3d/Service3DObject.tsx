'use client';

import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

interface Service3DObjectProps {
  type: 'branding' | 'web' | 'analytics' | 'paid' | string;
  isHovered?: boolean;
}

function ShapeGeometry({ type, isHovered }: Service3DObjectProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const speedMultiplier = isHovered ? 2.5 : 1.0;
    meshRef.current.rotation.y += delta * 0.4 * speedMultiplier;
    meshRef.current.rotation.x += delta * 0.2 * speedMultiplier;
  });

  if (type === 'branding') {
    // Octahedron / Diamond Crystal
    return (
      <mesh ref={meshRef} scale={isHovered ? 1.25 : 1}>
        <octahedronGeometry args={[1.3, 0]} />
        <meshPhysicalMaterial
          color="#ec4899"
          emissive="#be185d"
          emissiveIntensity={isHovered ? 0.8 : 0.4}
          roughness={0.1}
          metalness={0.7}
          clearcoat={1}
          transmission={0.6}
        />
      </mesh>
    );
  }

  if (type === 'web') {
    // Spatial Matrix Box Grid
    return (
      <mesh ref={meshRef} scale={isHovered ? 1.25 : 1}>
        <boxGeometry args={[1.6, 1.6, 1.6]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={isHovered ? 0.9 : 0.3}
          wireframe
        />
      </mesh>
    );
  }

  if (type === 'analytics') {
    // Cone Prism
    return (
      <mesh ref={meshRef} scale={isHovered ? 1.25 : 1}>
        <coneGeometry args={[1.2, 2, 6]} />
        <meshStandardMaterial
          color="#a855f7"
          emissive="#7e22ce"
          emissiveIntensity={isHovered ? 0.9 : 0.4}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>
    );
  }

  // Paid Media / Default Orbital Energy Sphere
  return (
    <mesh ref={meshRef} scale={isHovered ? 1.25 : 1}>
      <dodecahedronGeometry args={[1.2, 1]} />
      <meshStandardMaterial
        color="#f59e0b"
        emissive="#b45309"
        emissiveIntensity={isHovered ? 0.9 : 0.4}
        roughness={0.15}
        metalness={0.8}
        wireframe={!isHovered}
      />
    </mesh>
  );
}

export default function Service3DObject({ type, isHovered = false }: Service3DObjectProps) {
  return (
    <div className="w-16 h-16 relative flex items-center justify-center">
      <Canvas
        camera={{ position: [0, 0, 4.5], fov: 45 }}
        gl={{ alpha: true, antialias: true }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 5, 5]} intensity={1.5} color="#ffffff" />
        <pointLight position={[-5, -5, -2]} intensity={1} color="#a855f7" />
        <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
          <ShapeGeometry type={type} isHovered={isHovered} />
        </Float>
      </Canvas>
    </div>
  );
}
