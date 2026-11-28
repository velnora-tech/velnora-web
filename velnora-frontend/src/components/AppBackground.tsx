'use client';
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

const ParticleEnvironment = dynamic(() => import('./3d/ParticleEnvironment'), {
  ssr: false,
});

export default function AppBackground() {
  const [isLight, setIsLight] = useState(false);
  const [universe, setUniverse] = useState<'cosmic' | 'cyberpunk' | 'emerald' | 'solar' | 'ocean'>('cosmic');

  useEffect(() => {
    const updateThemeState = () => {
      const isL = document.documentElement.classList.contains('light-theme') || 
                  document.documentElement.classList.contains('light');
      setIsLight(isL);

      if (document.documentElement.classList.contains('theme-cyberpunk')) {
        setUniverse('cyberpunk');
      } else if (document.documentElement.classList.contains('theme-emerald')) {
        setUniverse('emerald');
      } else if (document.documentElement.classList.contains('theme-solar')) {
        setUniverse('solar');
      } else if (document.documentElement.classList.contains('theme-ocean')) {
        setUniverse('ocean');
      } else {
        setUniverse('cosmic');
      }
    };

    updateThemeState();

    const handleThemeChange = (e: any) => {
      const val = e.detail;
      if (val === 'daylight' || val === 'light') {
        setIsLight(true);
      } else if (val === 'midnight' || val === 'dark') {
        setIsLight(false);
      } else if (val === 'cyberpunk') {
        setUniverse('cyberpunk');
      } else if (val === 'emerald') {
        setUniverse('emerald');
      } else if (val === 'solar') {
        setUniverse('solar');
      } else if (val === 'ocean') {
        setUniverse('ocean');
      } else if (val === 'cosmic') {
        setUniverse('cosmic');
      }
    };

    window.addEventListener('velnora_theme_changed', handleThemeChange);
    const observer = new MutationObserver(updateThemeState);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      window.removeEventListener('velnora_theme_changed', handleThemeChange);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
      {/* 3D WebGL Subtle Ambient Particle Environment */}
      <ParticleEnvironment universe={universe} isLight={isLight} />

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ─── A. DAYLIGHT BASE ATMOSPHERES (CLEAN LUMINOUS TEXTURES) ─── */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {isLight && (
        <>
          {/* 1. CYBERPUNK DAYLIGHT (ELECTRIC PINK & TURQUOISE PASTEL GLOWS) */}
          {universe === 'cyberpunk' && (
            <>
              <div 
                className="absolute -top-32 -left-20 w-[950px] h-[950px] rounded-full blur-[140px] opacity-70"
                style={{ background: 'radial-gradient(circle, rgba(236, 72, 153, 0.28) 0%, rgba(6, 182, 212, 0.2) 45%, transparent 80%)' }}
              />
              <div 
                className="absolute top-10 right-0 w-[900px] h-[900px] rounded-full blur-[150px] opacity-75"
                style={{ background: 'radial-gradient(circle, rgba(6, 182, 212, 0.25) 0%, rgba(217, 70, 239, 0.2) 50%, transparent 85%)' }}
              />
              <div 
                className="absolute top-1/2 -left-20 w-[800px] h-[800px] rounded-full blur-[140px] opacity-65"
                style={{ background: 'radial-gradient(circle, rgba(244, 63, 94, 0.2) 0%, rgba(56, 189, 248, 0.18) 50%, transparent 75%)' }}
              />
              <div 
                className="absolute -bottom-40 right-10 w-[900px] h-[900px] rounded-full blur-[150px] opacity-75"
                style={{ background: 'radial-gradient(circle, rgba(236, 72, 153, 0.25) 0%, rgba(147, 51, 234, 0.15) 50%, transparent 80%)' }}
              />
            </>
          )}

          {/* 2. EMERALD DAYLIGHT (CRISP JADE & MINT CYBER GLOWS) */}
          {universe === 'emerald' && (
            <>
              <div 
                className="absolute -top-32 -left-20 w-[950px] h-[950px] rounded-full blur-[140px] opacity-70"
                style={{ background: 'radial-gradient(circle, rgba(16, 185, 129, 0.28) 0%, rgba(45, 212, 191, 0.2) 45%, transparent 80%)' }}
              />
              <div 
                className="absolute top-10 right-0 w-[900px] h-[900px] rounded-full blur-[150px] opacity-75"
                style={{ background: 'radial-gradient(circle, rgba(45, 212, 191, 0.25) 0%, rgba(132, 204, 22, 0.18) 50%, transparent 85%)' }}
              />
              <div 
                className="absolute top-1/2 -left-20 w-[800px] h-[800px] rounded-full blur-[140px] opacity-65"
                style={{ background: 'radial-gradient(circle, rgba(5, 150, 105, 0.22) 0%, rgba(14, 165, 233, 0.18) 50%, transparent 75%)' }}
              />
              <div 
                className="absolute -bottom-40 right-10 w-[900px] h-[900px] rounded-full blur-[150px] opacity-75"
                style={{ background: 'radial-gradient(circle, rgba(16, 185, 129, 0.25) 0%, rgba(20, 184, 166, 0.18) 50%, transparent 80%)' }}
              />
            </>
          )}

          {/* 3. SOLAR SUNRISE DAYLIGHT (AMBER GOLD & ROSE QUARTZ) */}
          {universe === 'solar' && (
            <>
              <div 
                className="absolute -top-32 -left-20 w-[950px] h-[950px] rounded-full blur-[140px] opacity-75"
                style={{ background: 'radial-gradient(circle, rgba(251, 191, 36, 0.32) 0%, rgba(244, 114, 182, 0.22) 45%, transparent 85%)' }}
              />
              <div 
                className="absolute top-10 right-0 w-[900px] h-[900px] rounded-full blur-[150px] opacity-75"
                style={{ background: 'radial-gradient(circle, rgba(251, 146, 60, 0.28) 0%, rgba(168, 85, 247, 0.18) 50%, transparent 85%)' }}
              />
              <div 
                className="absolute top-1/2 -left-20 w-[800px] h-[800px] rounded-full blur-[140px] opacity-65"
                style={{ background: 'radial-gradient(circle, rgba(244, 63, 94, 0.22) 0%, rgba(251, 191, 36, 0.18) 50%, transparent 75%)' }}
              />
              <div 
                className="absolute -bottom-40 right-10 w-[900px] h-[900px] rounded-full blur-[150px] opacity-75"
                style={{ background: 'radial-gradient(circle, rgba(251, 191, 36, 0.28) 0%, rgba(236, 72, 153, 0.18) 50%, transparent 80%)' }}
              />
            </>
          )}

          {/* 4. OCEAN DAYLIGHT */}
          {universe === 'ocean' && (
            <>
              <div 
                className="absolute -top-32 -left-20 w-[950px] h-[950px] rounded-full blur-[140px] opacity-70"
                style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, rgba(99, 102, 241, 0.2) 45%, transparent 85%)' }}
              />
              <div 
                className="absolute top-10 right-0 w-[900px] h-[900px] rounded-full blur-[150px] opacity-75"
                style={{ background: 'radial-gradient(circle, rgba(168, 85, 247, 0.28) 0%, rgba(56, 189, 248, 0.2) 50%, transparent 85%)' }}
              />
              <div 
                className="absolute top-1/2 -left-20 w-[800px] h-[800px] rounded-full blur-[140px] opacity-65"
                style={{ background: 'radial-gradient(circle, rgba(14, 165, 233, 0.22) 0%, rgba(168, 85, 247, 0.18) 50%, transparent 75%)' }}
              />
              <div 
                className="absolute -bottom-40 right-10 w-[900px] h-[900px] rounded-full blur-[150px] opacity-75"
                style={{ background: 'radial-gradient(circle, rgba(99, 102, 241, 0.25) 0%, rgba(236, 72, 153, 0.15) 50%, transparent 80%)' }}
              />
            </>
          )}

          {/* 5. VELNORA BRAND DAYLIGHT (DEFAULT: SOFT MIST, TEAL & SUBTLE TURQUOISE) */}
          {universe === 'cosmic' && (
            <>
              <div
                className="absolute -top-32 -left-20 w-[950px] h-[950px] rounded-full blur-[140px] opacity-60"
                style={{ background: 'radial-gradient(circle, rgba(20, 184, 166, 0.18) 0%, rgba(220, 237, 233, 0.35) 45%, transparent 85%)' }}
              />
              <div
                className="absolute top-10 right-0 w-[900px] h-[900px] rounded-full blur-[150px] opacity-65"
                style={{ background: 'radial-gradient(circle, rgba(15, 79, 75, 0.14) 0%, rgba(20, 184, 166, 0.16) 50%, transparent 85%)' }}
              />
              <div
                className="absolute top-1/2 -left-20 w-[800px] h-[800px] rounded-full blur-[140px] opacity-55"
                style={{ background: 'radial-gradient(circle, rgba(138, 169, 161, 0.2) 0%, rgba(220, 237, 233, 0.3) 50%, transparent 75%)' }}
              />
              <div
                className="absolute -bottom-40 right-10 w-[900px] h-[900px] rounded-full blur-[150px] opacity-65"
                style={{ background: 'radial-gradient(circle, rgba(20, 184, 166, 0.16) 0%, rgba(15, 79, 75, 0.12) 50%, transparent 80%)' }}
              />
            </>
          )}

          {/* Daylight Multi-Mesh Grid Overlay */}
          <div 
            className="absolute inset-0 opacity-40 mix-blend-multiply pointer-events-none"
            style={{
              backgroundImage: `
                radial-gradient(circle at 15% 20%, rgba(56, 189, 248, 0.14) 0%, transparent 40%),
                radial-gradient(circle at 85% 30%, rgba(168, 85, 247, 0.14) 0%, transparent 45%),
                radial-gradient(circle at 25% 75%, rgba(6, 182, 212, 0.12) 0%, transparent 40%),
                radial-gradient(circle at 80% 85%, rgba(244, 63, 94, 0.12) 0%, transparent 45%)
              `
            }}
          />
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ─── B. MIDNIGHT BASE ATMOSPHERES (DEEP CELESTIAL SPACE) ─── */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {!isLight && (
        <>
          {/* 1. CYBERPUNK NEON MIDNIGHT */}
          {universe === 'cyberpunk' && (
            <>
              <div className="absolute top-0 left-1/4 w-[850px] h-[850px] bg-pink-600/20 rounded-full blur-[160px] transform -translate-y-1/3 transition-all duration-500" />
              <div className="absolute top-1/3 right-0 w-[800px] h-[800px] bg-teal-400/20 rounded-full blur-[150px] transform translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-1/4 left-0 w-[750px] h-[750px] bg-fuchsia-500/18 rounded-full blur-[140px] transform -translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-0 right-1/3 w-[700px] h-[700px] bg-cyan-400/20 rounded-full blur-[130px] transform translate-y-1/4 transition-all duration-500" />
              <div 
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{
                  backgroundImage: 'linear-gradient(to right, rgba(236,72,153,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(6,182,212,0.06) 1px, transparent 1px)',
                  backgroundSize: '48px 48px'
                }}
              />
            </>
          )}

          {/* 2. EMERALD MATRIX MIDNIGHT */}
          {universe === 'emerald' && (
            <>
              <div className="absolute top-0 left-1/4 w-[850px] h-[850px] bg-emerald-500/20 rounded-full blur-[160px] transform -translate-y-1/3 transition-all duration-500" />
              <div className="absolute top-1/3 right-0 w-[800px] h-[800px] bg-teal-400/18 rounded-full blur-[150px] transform translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-1/4 left-0 w-[750px] h-[750px] bg-lime-500/16 rounded-full blur-[140px] transform -translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-0 right-1/3 w-[700px] h-[700px] bg-emerald-600/18 rounded-full blur-[130px] transform translate-y-1/4 transition-all duration-500" />
              <div 
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{
                  backgroundImage: 'linear-gradient(to right, rgba(16,185,129,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(45,212,191,0.06) 1px, transparent 1px)',
                  backgroundSize: '44px 44px'
                }}
              />
            </>
          )}

          {/* 3. SOLAR SUNRISE MIDNIGHT */}
          {universe === 'solar' && (
            <>
              <div className="absolute top-0 left-1/4 w-[850px] h-[850px] bg-amber-500/20 rounded-full blur-[160px] transform -translate-y-1/3 transition-all duration-500" />
              <div className="absolute top-1/3 right-0 w-[800px] h-[800px] bg-rose-500/18 rounded-full blur-[150px] transform translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-1/4 left-0 w-[750px] h-[750px] bg-purple-600/18 rounded-full blur-[140px] transform -translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-0 right-1/3 w-[700px] h-[700px] bg-amber-600/18 rounded-full blur-[130px] transform translate-y-1/4 transition-all duration-500" />
            </>
          )}

          {/* 4. OCEAN MIDNIGHT */}
          {universe === 'ocean' && (
            <>
              <div className="absolute top-0 left-1/4 w-[850px] h-[850px] bg-sky-600/18 rounded-full blur-[160px] transform -translate-y-1/3 transition-all duration-500" />
              <div className="absolute top-1/3 right-0 w-[800px] h-[800px] bg-cyan-500/18 rounded-full blur-[150px] transform translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-1/4 left-0 w-[750px] h-[750px] bg-indigo-600/16 rounded-full blur-[140px] transform -translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-0 right-1/3 w-[700px] h-[700px] bg-blue-700/18 rounded-full blur-[130px] transform translate-y-1/4 transition-all duration-500" />
            </>
          )}

          {/* 5. VELNORA BRAND MIDNIGHT (DEEP TEAL & TURQUOISE) */}
          {universe === 'cosmic' && (
            <>
              <div className="absolute top-0 left-1/4 w-[850px] h-[850px] bg-[#0F4F4B]/25 rounded-full blur-[160px] transform -translate-y-1/3 transition-all duration-500" />
              <div className="absolute top-1/3 right-0 w-[800px] h-[800px] bg-[#14B8A6]/18 rounded-full blur-[150px] transform translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-1/4 left-0 w-[750px] h-[750px] bg-[#0A2A2F]/40 rounded-full blur-[140px] transform -translate-x-1/4 transition-all duration-500" />
              <div className="absolute bottom-0 right-1/3 w-[700px] h-[700px] bg-[#14B8A6]/15 rounded-full blur-[130px] transform translate-y-1/4 transition-all duration-500" />
            </>
          )}
        </>
      )}
    </div>
  );
}
