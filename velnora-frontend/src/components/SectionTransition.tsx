'use client';

import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';

interface SectionTransitionProps {
  variant?: 'wave' | 'curve' | 'angle' | 'glow-horizon';
  direction?: 'up' | 'down';
  className?: string;
}

export default function SectionTransition({
  variant = 'wave',
  direction = 'down',
  className = '',
}: SectionTransitionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: false, margin: '-40px' });

  if (variant === 'wave') {
    return (
      <div ref={ref} className={`relative w-full overflow-hidden pointer-events-none select-none z-10 py-4 ${className}`}>
        {/* Ambient Glow Aura */}
        <div 
          className="absolute inset-0 flex items-center justify-center opacity-30 dark:opacity-40 blur-3xl"
          style={{
            background: 'radial-gradient(ellipse 80% 50% at 50% 50%, rgba(20, 184, 166, 0.2) 0%, rgba(15, 79, 75, 0.1) 50%, transparent 80%)'
          }}
        />

        {/* Organic Flowing SVG Wave with Glowing Gradient Stroke */}
        <svg 
          viewBox="0 0 1440 120" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-12 sm:h-16 md:h-20 text-[#14B8A6]/20 dark:text-[#14B8A6]/25 preserve-3d"
        >
          <defs>
            <linearGradient id="waveGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.0" />
              <stop offset="25%" stopColor="#14B8A6" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#0F4F4B" stopOpacity="1.0" />
              <stop offset="75%" stopColor="#2dd4bf" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.0" />
            </linearGradient>
            <filter id="waveGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Animated Glowing Wave Stroke */}
          <motion.path
            d="M0,60 C320,120 480,0 720,60 C960,120 1120,0 1440,60"
            stroke="url(#waveGradient)"
            strokeWidth="2.5"
            fill="none"
            filter="url(#waveGlow)"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={inView ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Secondary Shimmer Wave */}
          <motion.path
            d="M0,60 C320,0 480,120 720,60 C960,0 1120,120 1440,60"
            stroke="url(#waveGradient)"
            strokeWidth="1.2"
            strokeDasharray="6 6"
            fill="none"
            opacity="0.4"
            initial={{ pathLength: 0 }}
            animate={inView ? { pathLength: 1 } : { pathLength: 0 }}
            transition={{ duration: 1.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
      </div>
    );
  }

  if (variant === 'curve') {
    return (
      <div ref={ref} className={`relative w-full overflow-hidden pointer-events-none select-none z-10 py-6 ${className}`}>
        <svg viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-10 sm:h-14">
          <defs>
            <linearGradient id="curveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0F4F4B" stopOpacity="0" />
              <stop offset="50%" stopColor="#14B8A6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path
            d="M0,80 Q720,0 1440,80"
            stroke="url(#curveGrad)"
            strokeWidth="2"
            fill="none"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={inView ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
      </div>
    );
  }

  if (variant === 'angle') {
    return (
      <div ref={ref} className={`relative w-full overflow-hidden pointer-events-none select-none z-10 py-6 ${className}`}>
        <div className="w-full h-[1.5px] bg-gradient-to-r from-transparent via-[#14B8A6] to-transparent transform -skew-y-1 shadow-[0_0_15px_rgba(20,184,166,0.5)]" />
      </div>
    );
  }

  // Default: glow-horizon
  return (
    <div ref={ref} className={`relative w-full max-w-6xl mx-auto px-6 py-8 overflow-hidden pointer-events-none select-none z-10 ${className}`}>
      <div className="flex items-center justify-center">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={inView ? { scaleX: 1 } : { scaleX: 0 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 h-[1.5px] origin-right bg-gradient-to-r from-transparent via-[#0F4F4B] to-[#14B8A6]"
        />
        <div className="mx-4 w-3 h-3 rotate-45 bg-[#14B8A6] rounded-sm shadow-[0_0_12px_rgba(20,184,166,0.6)] animate-pulse" />
        <motion.div
          initial={{ scaleX: 0 }}
          animate={inView ? { scaleX: 1 } : { scaleX: 0 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 h-[1.5px] origin-left bg-gradient-to-l from-transparent via-[#14B8A6] to-[#0F4F4B]"
        />
      </div>
    </div>
  );
}
