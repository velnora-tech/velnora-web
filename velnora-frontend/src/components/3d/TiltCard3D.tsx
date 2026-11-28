'use client';

import React, { useRef, useState, MouseEvent } from 'react';
import { motion, useSpring, useMotionValue, useTransform } from 'framer-motion';

interface TiltCard3DProps {
  children: React.ReactNode;
  className?: string;
  maxTiltX?: number;
  maxTiltY?: number;
  scaleOnHover?: number;
  glareOpacity?: number;
  glowColor?: string;
  onClick?: () => void;
}

export default function TiltCard3D({
  children,
  className = '',
  maxTiltX = 2,
  maxTiltY = 2,
  scaleOnHover = 1.008,
  glareOpacity = 0.08,
  glowColor = 'rgba(20, 184, 166, 0.2)',
  onClick,
}: TiltCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  // Motion values for smooth raw coordinates
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);

  // Springs for silky physics-based tilt dampening
  const rotateX = useSpring(useTransform(y, [0, 1], [maxTiltX, -maxTiltX]), {
    stiffness: 240,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(x, [0, 1], [-maxTiltY, maxTiltY]), {
    stiffness: 240,
    damping: 22,
  });

  // Specular light sheen coordinates (%)
  const glareX = useTransform(x, [0, 1], ['0%', '100%']);
  const glareY = useTransform(y, [0, 1], ['0%', '100%']);

  // Subtle box-shadow shift based on tilt
  const shadowX = useSpring(useTransform(x, [0, 1], [-6, 6]), { stiffness: 200, damping: 25 });
  const shadowY = useSpring(useTransform(y, [0, 1], [-6, 8]), { stiffness: 200, damping: 25 });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left) / rect.width;
    const mouseY = (e.clientY - rect.top) / rect.height;

    x.set(mouseX);
    y.set(mouseY);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    x.set(0.5);
    y.set(0.5);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        perspective: 1100,
        transformStyle: 'preserve-3d',
      }}
      className={`relative group cursor-pointer ${className}`}
    >
      <motion.div
        style={{
          rotateX: isHovered ? rotateX : 0,
          rotateY: isHovered ? rotateY : 0,
          scale: isHovered ? scaleOnHover : 1,
          transformStyle: 'preserve-3d',
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="relative w-full h-full rounded-2xl transition-shadow duration-300"
      >
        {/* Ambient 3D Dynamic Glow Shadow behind card */}
        <motion.div
          className="absolute inset-0 rounded-2xl pointer-events-none transition-opacity duration-500 opacity-0 group-hover:opacity-100 -z-10 blur-2xl"
          style={{
            background: glowColor,
            translateX: shadowX,
            translateY: shadowY,
          }}
        />

        {/* 1. Holographic Rainbow Refraction Foil Sheen Overlay */}
        <motion.div
          className="absolute inset-0 rounded-2xl pointer-events-none z-30 transition-opacity duration-500 opacity-0 group-hover:opacity-75 overflow-hidden mix-blend-color-dodge"
          style={{
            background: useTransform(
              [glareX, glareY],
              ([gx, _gy]: any[]) =>
                `linear-gradient(${115 + (parseFloat(String(gx)) - 50) * 0.4}deg, transparent 15%, rgba(236,72,153,0.22) 30%, rgba(6,182,212,0.28) 48%, rgba(168,85,247,0.25) 65%, transparent 85%)`
            ),
          }}
        />

        {/* 2. Specular Light Glare Reflection (Tracks Mouse Position) */}
        <motion.div
          className="absolute inset-0 rounded-2xl pointer-events-none z-30 transition-opacity duration-300 opacity-0 group-hover:opacity-100 overflow-hidden"
          style={{
            background: useTransform(
              [glareX, glareY],
              ([gx, gy]: any[]) =>
                `radial-gradient(circle 260px at ${gx} ${gy}, rgba(255, 255, 255, ${glareOpacity}) 0%, rgba(255, 255, 255, 0) 70%)`
            ),
          }}
        />

        {/* 3. Glowing Dynamic Border Specular Light */}
        <motion.div
          className="absolute inset-0 rounded-2xl pointer-events-none z-20 transition-opacity duration-300 opacity-0 group-hover:opacity-100 p-[1px]"
          style={{
            background: useTransform(
              [glareX, glareY],
              ([gx, gy]: any[]) =>
                `radial-gradient(450px circle at ${gx} ${gy}, rgba(216, 180, 254, 0.7) 0%, rgba(99, 102, 241, 0.4) 40%, transparent 80%)`
            ),
            mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            maskComposite: 'exclude',
            WebkitMaskComposite: 'xor',
          }}
        />

        {/* Card Content Shell with preserve-3d */}
        <div className="relative w-full h-full rounded-2xl [transform-style:preserve-3d]">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}
