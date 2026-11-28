'use client';

import React, { useRef, useState, useCallback } from 'react';
import { motion, useSpring } from 'framer-motion';

interface HoloCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
  spotlight?: boolean;
}

export default function HoloCard({
  children,
  className = '',
  glowColor = 'rgba(168, 85, 247, 0.35)',
  spotlight = true,
}: HoloCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [spotlightPos, setSpotlightPos] = useState({ x: 50, y: 50, px: 0, py: 0 });

  // Spring physics for buttery-smooth 3D tilt
  const springConfig = { stiffness: 220, damping: 22 };
  const rotateX = useSpring(0, springConfig);
  const rotateY = useSpring(0, springConfig);
  const scale = useSpring(1, springConfig);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const normX = x / rect.width; // 0 to 1
    const normY = y / rect.height; // 0 to 1

    // Calculate 3D tilt angles
    const rotX = (normY - 0.5) * -18;
    const rotY = (normX - 0.5) * 18;

    rotateX.set(rotX);
    rotateY.set(rotY);

    setSpotlightPos({
      x: normX * 100,
      y: normY * 100,
      px: x,
      py: y,
    });
  }, [rotateX, rotateY]);

  const handleMouseEnter = () => {
    setIsHovered(true);
    scale.set(1.02);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    rotateX.set(0);
    rotateY.set(0);
    scale.set(1);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative rounded-3xl group"
      style={{ perspective: '1100px' }}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          scale,
          transformStyle: 'preserve-3d',
        }}
        className={`relative w-full h-full rounded-3xl transition-shadow duration-300 ${className}`}
      >
        {/* 1. Holographic Rainbow Refraction Foil Sheen */}
        <div
          className={`absolute inset-0 rounded-3xl pointer-events-none transition-opacity duration-500 z-20 overflow-hidden mix-blend-color-dodge ${
            isHovered ? 'opacity-80' : 'opacity-0'
          }`}
          style={{
            background: `
              linear-gradient(
                ${105 + (spotlightPos.x - 50) * 0.5}deg,
                transparent 15%,
                rgba(236, 72, 153, 0.25) 30%,
                rgba(6, 182, 212, 0.3) 48%,
                rgba(168, 85, 247, 0.28) 65%,
                transparent 85%
              )
            `,
          }}
        />

        {/* 2. Dynamic Specular Glare Spotlight */}
        {spotlight && (
          <div
            className={`absolute inset-0 rounded-3xl pointer-events-none transition-opacity duration-300 z-20 ${
              isHovered ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              background: `radial-gradient(circle 220px at ${spotlightPos.px}px ${spotlightPos.py}px, rgba(255, 255, 255, 0.22), transparent 70%)`,
            }}
          />
        )}

        {/* 3. Subtle Outer Glow Border */}
        <div
          className={`absolute -inset-0.5 rounded-3xl pointer-events-none transition-opacity duration-500 -z-10 blur-sm ${
            isHovered ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background: `radial-gradient(circle at ${spotlightPos.x}% ${spotlightPos.y}%, ${glowColor}, transparent 70%)`,
          }}
        />

        {/* Card Children Content (with 3D pop-out depth) */}
        <div className="relative z-10 w-full h-full transform-gpu" style={{ transform: 'translateZ(10px)' }}>
          {children}
        </div>
      </motion.div>
    </div>
  );
}
