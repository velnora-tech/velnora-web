'use client';
import { motion } from 'framer-motion';
import { MessageSquare } from 'lucide-react';

export default function FloatingCTA() {
  return (
    <motion.a
      href="#contact"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 2, type: 'spring' }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="fixed bottom-8 right-6 z-50 flex items-center gap-2 px-5 py-3 rounded-[10px] bg-[#14B8A6] hover:bg-[#0d9488] text-[#0A2A2F] font-semibold text-sm shadow-[0_4px_20px_rgba(20,184,166,0.35)] transition-all cursor-pointer"
    >
      <MessageSquare className="w-4 h-4" />
      <span className="hidden sm:block">Let&apos;s Work Together</span>
      <span className="sm:hidden">Consultation</span>
    </motion.a>
  );
}
