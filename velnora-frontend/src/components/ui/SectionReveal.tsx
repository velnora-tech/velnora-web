'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';

interface SectionRevealProps {
  children: React.ReactNode;
  className?: string;
  effect?: 'scale-up' | 'parallax-depth' | 'curtain' | 'slide-up';
  delay?: number;
}

export default function SectionReveal({
  children,
  className = '',
  effect = 'scale-up',
  delay = 0,
}: SectionRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  // Smooth spring physics for natural fluid inertia
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  // Scroll transforms for full-section entrance & exit transitions
  const scale = useTransform(smoothProgress, [0, 0.25, 0.75, 1], [0.93, 1, 1, 0.96]);
  const opacity = useTransform(smoothProgress, [0, 0.2, 0.8, 1], [0.35, 1, 1, 0.5]);
  const y = useTransform(smoothProgress, [0, 0.25, 0.75, 1], [60, 0, 0, -40]);
  const rotateX = useTransform(smoothProgress, [0, 0.25, 0.75, 1], [3, 0, 0, -2]);

  return (
    <div ref={ref} className="relative w-full" style={{ perspective: '1200px' }}>
      <motion.div
        style={{
          scale,
          opacity,
          y,
          rotateX,
          transformStyle: 'preserve-3d',
        }}
        transition={{
          duration: 0.85,
          ease: [0.16, 1, 0.3, 1],
          delay,
        }}
        className={`w-full will-change-transform ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}
