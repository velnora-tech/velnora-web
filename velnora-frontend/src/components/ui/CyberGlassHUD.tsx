'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, Command, X, ArrowUp } from 'lucide-react';

interface Props {
  onOpenCommandCenter: () => void;
  initiallyOpen?: boolean;
}

const RADAR_SECTIONS = [
  { id: 'hero', code: '01', name: 'HERO' },
  { id: 'portfolio', code: '02', name: 'WORK' },
  { id: 'about', code: '03', name: 'ABOUT' },
  { id: 'services', code: '04', name: 'SERVICES' },
  { id: 'process', code: '05', name: 'PROCESS' },
  { id: 'blog', code: '06', name: 'BLOG' },
  { id: 'faq', code: '07', name: 'FAQ' },
  { id: 'contact', code: '09', name: 'CONTACT' },
];

export default function CyberGlassHUD({ onOpenCommandCenter, initiallyOpen = false }: Props) {
  const [activeSection, setActiveSection] = useState('hero');
  const [scrollPercent, setScrollPercent] = useState(0);
  const [isOpen, setIsOpen] = useState(initiallyOpen);
  const [isLight, setIsLight] = useState(false);

  // Detect Theme for High-Contrast Rendering
  useEffect(() => {
    const checkTheme = () => {
      const isL = document.body.classList.contains('light-theme') || 
                  document.documentElement.classList.contains('light-theme');
      setIsLight(isL);
    };
    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  // Track active section and scroll depth
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      const currentScroll = window.scrollY;
      const progress = totalHeight > 0 ? Math.min(100, Math.round((currentScroll / totalHeight) * 100)) : 0;
      setScrollPercent(progress);

      // Scent current visible section
      const scrollMiddle = currentScroll + window.innerHeight * 0.35;
      for (const sec of RADAR_SECTIONS) {
        const targetId = sec.id === 'hero' ? 'home' : sec.id === 'portfolio' ? 'work' : sec.id;
        const el = document.getElementById(sec.id) || document.getElementById(targetId) || document.querySelector(`[id="${sec.id}"]`);
        if (el) {
          const rect = el.getBoundingClientRect();
          const top = rect.top + currentScroll;
          const bottom = top + rect.height;
          if (scrollMiddle >= top && scrollMiddle <= bottom) {
            setActiveSection(sec.id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleWarpTo = (id: string) => {
    const targetId = id === 'hero' ? 'home' : id === 'portfolio' ? 'work' : id;
    const el = document.getElementById(id) || document.getElementById(targetId) || document.querySelector(`[id="${id}"]`);
    if (el) {
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 70);
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const currentSecObj = RADAR_SECTIONS.find(s => s.id === activeSection) || RADAR_SECTIONS[0];

  return (
    <div className="fixed bottom-5 left-4 sm:bottom-6 sm:left-6 z-50 select-none font-sans">
      <AnimatePresence mode="wait">
        {!isOpen ? (
          /* ─── 1. COMPACT CIRCULAR RADAR ORB (DEFAULT CLOSED STATE) ─── */
          <motion.button
            type="button"
            aria-label="Open section guide"
            key="orb-circle"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setIsOpen(true)}
            className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center cursor-pointer backdrop-blur-2xl group transition-all ${
              isLight
                ? 'bg-white/95 border-2 border-[#14B8A6]/70 shadow-[0_10px_30px_rgba(20,184,166,0.25)] hover:shadow-[0_0_30px_rgba(20,184,166,0.5)]'
                : 'bg-[#0A2A2F]/95 border-2 border-[#14B8A6]/60 shadow-[0_10px_35px_rgba(20,184,166,0.35)] hover:shadow-[0_0_30px_rgba(20,184,166,0.6)]'
            }`}
            title="Click to Open Section Radar & Teleporter"
          >
            {/* Ambient Radial Pulse Glow */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-[#0F4F4B] via-[#14B8A6] to-[#DCEDE9] blur-md opacity-40 group-hover:opacity-80 transition-opacity" />

            {/* Circular SVG Scroll Progress Ring */}
            <svg className="absolute inset-0 w-full h-full -rotate-90 transform p-0.5" viewBox="0 0 36 36">
              <path
                className={isLight ? 'text-[#DCEDE9]' : 'text-white/10'}
                strokeWidth="3.2"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className={isLight ? 'text-[#0F4F4B]' : 'text-[#14B8A6] drop-shadow-[0_0_8px_rgba(20,184,166,0.8)]'}
                strokeDasharray={`${scrollPercent}, 100`}
                strokeWidth="3.4"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>

            {/* Inner Content: Section Code & Pulsing Radar Dot */}
            <div className="relative z-10 flex flex-col items-center justify-center">
              <span className={`text-[10px] sm:text-[11px] font-mono font-black tracking-tighter ${isLight ? 'text-[#0A2A2F] font-black' : 'text-white drop-shadow-sm'}`}>
                {currentSecObj.code}
              </span>
              <div className="w-1.5 h-1.5 rounded-full bg-[#14B8A6] animate-ping mt-0.5" />
            </div>
          </motion.button>
        ) : (
          /* ─── 2. EXPANDED HIGH-CONTRAST TELEPORTER HUD (OPEN STATE) ─── */
          <motion.div
            key="expanded-hud"
            initial={{ opacity: 0, scale: 0.85, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 15 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className={`w-[calc(100vw-32px)] max-w-xs sm:w-80 rounded-3xl p-3.5 sm:p-4 shadow-2xl backdrop-blur-3xl space-y-3 border-2 transition-all ${
              isLight
                ? 'bg-[#F7F9F8]/98 border-[#DCEDE9] shadow-[0_20px_60px_rgba(10,42,47,0.15)] text-[#0A2A2F]'
                : 'bg-[#0A2A2F]/98 border-[#0F4F4B] shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_40px_rgba(20,184,166,0.25)] text-white'
            }`}
          >
            {/* Header Title & Close Button */}
            <div className={`flex items-center justify-between pb-2.5 border-b ${isLight ? 'border-[#DCEDE9]' : 'border-white/15'}`}>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-[#14B8A6] flex items-center justify-center shadow-md shadow-[#14B8A6]/40">
                  <Compass className="w-3.5 h-3.5 text-[#0A2A2F]" />
                </div>
                <div>
                  <h4 className={`text-xs font-black uppercase tracking-wider ${isLight ? 'text-[#0A2A2F] font-black' : 'text-white'}`}>Radar Teleporter</h4>
                  <p className={`text-[10px] font-bold ${isLight ? 'text-[#0F4F4B]' : 'text-[#14B8A6]'}`}>{scrollPercent}% Scroll Depth &bull; [{currentSecObj.code} {currentSecObj.name}]</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  isLight ? 'bg-slate-200/60 hover:bg-slate-200 text-[#0A2A2F]' : 'bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white'
                }`}
                title="Collapse Radar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3x3 Teleport Grid with High Contrast */}
            <div className="grid grid-cols-3 gap-1.5">
              {RADAR_SECTIONS.map(sec => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    onClick={() => handleWarpTo(sec.id)}
                    className={`p-2 rounded-xl text-left transition-all cursor-pointer flex flex-col justify-between select-none ${
                      isActive
                        ? 'bg-gradient-to-br from-[#0F4F4B] via-[#14B8A6] to-[#0A2A2F] text-white font-black shadow-lg shadow-[#14B8A6]/40 ring-2 ring-[#14B8A6]'
                        : isLight
                          ? 'bg-[#DCEDE9]/60 hover:bg-[#DCEDE9] text-[#0A2A2F] border border-[#8AA9A1]/40 hover:border-[#14B8A6] font-bold shadow-sm'
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/15 hover:border-[#14B8A6] font-bold'
                    }`}
                  >
                    <span className={`text-[9px] font-mono font-black ${isActive ? 'text-white' : isLight ? 'text-[#0F4F4B] font-black' : 'text-[#14B8A6]'}`}>
                      {sec.code}
                    </span>
                    <span className={`text-[10px] font-black tracking-wide truncate mt-1 ${isActive ? 'text-white' : isLight ? 'text-[#0A2A2F] font-black' : 'text-white'}`}>
                      {sec.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Actions Bar */}
            <div className={`pt-2 border-t flex items-center justify-between gap-2 ${isLight ? 'border-[#DCEDE9]' : 'border-white/15'}`}>
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenCommandCenter();
                }}
                className="flex-1 py-1.5 px-2.5 rounded-xl bg-gradient-to-r from-[#0F4F4B] to-[#14B8A6] hover:from-[#14B8A6] hover:to-[#0F4F4B] text-white font-black text-[10px] shadow-md shadow-[#14B8A6]/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Command className="w-3 h-3 text-white" />
                <span className="text-white font-black">Command Hub (⌘K)</span>
              </button>

              <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className={`p-1.5 rounded-xl text-[10px] font-bold transition-colors cursor-pointer border ${
                  isLight
                    ? 'bg-slate-200/60 hover:bg-slate-200 text-[#0A2A2F] border-[#DCEDE9]'
                    : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
                }`}
                title="Scroll to Top"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
