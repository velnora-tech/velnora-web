'use client';

import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

function GlobeMesh() {
  const globeRef = useRef<THREE.Mesh>(null);
  const atmosphereRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += delta * 0.15;
    }
    if (atmosphereRef.current) {
      atmosphereRef.current.rotation.y -= delta * 0.08;
    }
  });

  return (
    <group>
      {/* Low-poly wireframe globe */}
      <mesh ref={globeRef} scale={2.4}>
        <icosahedronGeometry args={[1.5, 3]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={0.6}
          wireframe
        />
      </mesh>

      {/* Atmospheric outer glow shell */}
      <mesh ref={atmosphereRef} scale={2.7}>
        <sphereGeometry args={[1.5, 32, 32]} />
        <meshPhysicalMaterial
          color="#a855f7"
          transmission={0.9}
          roughness={0.1}
          opacity={0.3}
          transparent
        />
      </mesh>
    </group>
  );
}

export default function Globe3DScene() {
  return (
    <div className="absolute inset-0 pointer-events-none z-0 opacity-45 overflow-hidden">
      <Canvas
        camera={{ position: [0, 0, 8], fov: 45 }}
        gl={{ alpha: true, antialias: true }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} color="#a855f7" />
        <pointLight position={[-10, -10, -5]} intensity={1} color="#38bdf8" />

        <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.6}>
          <GlobeMesh />
        </Float>
      </Canvas>
    </div>
  );
}
