'use client';

import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';

export default function SectionDivider({ label }: { label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: false, margin: '-60px' });

  return (
    <div ref={ref} className="relative w-full max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 overflow-hidden pointer-events-none select-none z-10">
      {/* 1. Ambient Prismatic Horizon Glow */}
      <div 
        className="absolute inset-0 flex items-center justify-center opacity-40 dark:opacity-60 blur-3xl transition-all duration-1000"
        style={{
          background: 'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(168, 85, 247, 0.22) 0%, rgba(6, 182, 212, 0.14) 50%, transparent 80%)'
        }}
      />

      {/* 2. Expanding Laser Light Beams & Center Glowing Crystal */}
      <div className="relative flex items-center justify-center">
        {/* Left Beam Wing */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={inView ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 h-[1.5px] origin-right bg-gradient-to-r from-transparent via-purple-500/40 to-purple-600 dark:via-purple-400/50 dark:to-cyan-400"
        />

        {/* Center Glowing Diamond Beacon */}
        <motion.div
          initial={{ scale: 0, opacity: 0, rotate: -45 }}
          animate={inView ? { scale: 1, opacity: 1, rotate: 0 } : { scale: 0, opacity: 0, rotate: -45 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="mx-3.5 relative flex items-center justify-center"
        >
          {/* Outer Breathing Aura Glow */}
          <div className="absolute w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400 blur-md opacity-70 animate-pulse" />
          
          {/* Center Glass Diamond */}
          <div className="relative w-5 h-5 rounded-lg rotate-45 bg-gradient-to-br from-purple-600 via-pink-500 to-cyan-400 p-[1.5px] shadow-lg shadow-purple-500/40">
            <div className="w-full h-full bg-slate-900/90 dark:bg-[#05000f] rounded-[6px] flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-purple-400 to-cyan-300 animate-ping" />
            </div>
          </div>
        </motion.div>

        {/* Right Beam Wing */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={inView ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 h-[1.5px] origin-left bg-gradient-to-l from-transparent via-pink-500/40 to-pink-600 dark:via-pink-400/50 dark:to-purple-400"
        />
      </div>

      {label && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="text-center mt-3"
        >
          <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-purple-500/10 dark:bg-purple-950/40 border border-purple-500/25 text-purple-700 dark:text-purple-300">
            {label}
          </span>
        </motion.div>
      )}
    </div>
  );
}
