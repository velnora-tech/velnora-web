'use client';

import { motion } from 'framer-motion';
import AppBackground from '@/components/AppBackground';
import VelnoraLogo from '@/components/VelnoraLogo';

export default function Loading() {
  return (
    <div className="min-h-screen font-sans flex flex-col items-center justify-center p-6 relative overflow-hidden transition-colors duration-300">
      <AppBackground />

      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
        {/* Animated Glowing Logo Frame */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: [0.95, 1.05, 0.95], opacity: 1 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="relative mb-6"
        >
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-[#0F4F4B] to-[#14B8A6] blur-xl opacity-50 animate-pulse" />
          <div className="w-16 h-16 rounded-2xl bg-[#0A2A2F] border-2 border-[#14B8A6]/50 shadow-2xl relative z-10 p-2.5 flex items-center justify-center">
            <VelnoraLogo variant="icon" size="xl" className="w-full h-full text-[#F7F9F8]" />
          </div>
        </motion.div>

        {/* Brand Name */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-2"
        >
          <VelnoraLogo variant="wordmark" size="md" className="h-6 text-[#0A2A2F] dark:text-[#F7F9F8]" />
        </motion.div>

        <p className="text-xs font-bold text-slate-600 dark:text-[#DCEDE9] mb-6 tracking-wide">
          Loading your growth environment...
        </p>

        {/* Animated Progress Bar */}
        <div className="w-full h-1.5 bg-[#14B8A6]/15 dark:bg-white/10 rounded-full overflow-hidden relative shadow-inner">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-1/2 h-full bg-gradient-to-r from-[#0F4F4B] to-[#14B8A6] rounded-full shadow-lg"
          />
        </div>

        {/* Subtle Status Text */}
        <p className="text-[11px] font-semibold text-slate-400 dark:text-gray-400 mt-4 animate-pulse">
          Connecting to secure server...
        </p>
      </div>
    </div>
  );
}
