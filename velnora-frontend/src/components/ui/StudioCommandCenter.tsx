'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Zap,
  Calculator,
  Compass,
  Palette,
  ArrowRight,
  X,
  CheckCircle2,
  Clock,
  Sun,
  Moon,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onOpenConsultation?: () => void;
}

const SECTIONS = [
  { id: 'hero', name: 'Hero / Introduction', code: '01', desc: 'Agency tagline, trust badges & hero video' },
  { id: 'stats', name: 'Performance Metrics', code: '02', desc: '50+ clients, 3x growth & retention stats' },
  { id: 'about', name: 'About & Philosophy', code: '03', desc: 'Agency mission, values & comparison grid' },
  { id: 'services', name: 'Services & Pricing', code: '04', desc: 'Bento grid of design, branding & ad packages' },
  { id: 'process', name: '4-Step Production Pipeline', code: '05', desc: 'Discovery, strategy, sprint & delivery' },
  { id: 'portfolio', name: 'Case Studies & Deliverables', code: '06', desc: 'Live client work, branding & video edits' },
  { id: 'testimonials', name: 'Client Endorsements', code: '07', desc: 'Founder testimonials & video reviews' },
  { id: 'blog', name: 'Growth Insights & Articles', code: '08', desc: 'Design systems, ad scaling & marketing' },
  { id: 'contact', name: 'Launch Inquiry & Consultation', code: '09', desc: 'Multi-step onboarding form & booking' },
];

const COLOR_UNIVERSES = [
  { id: 'cosmic', name: 'Deep Teal & Turquoise', icon: '🌌', colors: 'from-[#0A2A2F] via-[#0F4F4B] to-[#14B8A6]', desc: 'Official VELNORA brand palette: Deep teal, seafoam & turquoise' },
  { id: 'cyberpunk', name: 'Cyberpunk Neon', icon: '⚡', colors: 'from-pink-500 via-purple-600 to-teal-400', desc: 'Electric fuchsia, neon turquoise & laser highlights' },
  { id: 'emerald', name: 'Emerald Matrix', icon: '🌿', colors: 'from-emerald-500 via-teal-600 to-cyan-600', desc: 'Obsidian jade, cyber emerald & mint stardust' },
  { id: 'solar', name: 'Solar Amber', icon: '☀️', colors: 'from-amber-400 via-rose-400 to-purple-500', desc: 'Golden sunrise, warm amber & rose coral motes' },
  { id: 'ocean', name: 'Electric Ocean', icon: '🌊', colors: 'from-cyan-400 via-blue-500 to-indigo-600', desc: 'Azure sky blue, bright cobalt & sapphire breeze' },
];

const ESTIMATOR_SERVICES = [
  { id: 'brand', name: 'Brand Identity & Design System', basePrice: 1200, time: '4-6 days' },
  { id: 'landing', name: 'High-Converting Landing Page', basePrice: 1800, time: '5-7 days' },
  { id: 'video', name: 'Viral Motion & Video Production', basePrice: 950, time: '3-5 days' },
  { id: 'social', name: 'Full-Funnel Social Retainer', basePrice: 2400, time: 'Monthly' },
  { id: 'growth', name: 'Enterprise Complete Growth Suite', basePrice: 4500, time: '2-3 weeks' },
];

export default function StudioCommandCenter({ isOpen, onClose, onOpenConsultation }: Props) {
  const [activeTab, setActiveTab] = useState<'teleport' | 'calculator' | 'atmosphere'>('teleport');
  const [search, setSearch] = useState('');
  const [activeUniverse, setActiveUniverse] = useState('cosmic');
  const [isLight, setIsLight] = useState(false);

  // Estimator State
  const [selectedService, setSelectedService] = useState(ESTIMATOR_SERVICES[0].id);
  const [turnaroundSpeed, setTurnaroundSpeed] = useState<'standard' | 'express'>('standard');
  const [revisionsOption, setRevisionsOption] = useState<'standard' | 'unlimited'>('unlimited');

  // Detect Theme for High-Contrast Rendering
  useEffect(() => {
    const checkTheme = () => {
      const isL = document.body.classList.contains('light-theme') || 
                  document.documentElement.classList.contains('light-theme');
      setIsLight(isL);

      if (document.documentElement.classList.contains('theme-cyberpunk')) setActiveUniverse('cyberpunk');
      else if (document.documentElement.classList.contains('theme-emerald')) setActiveUniverse('emerald');
      else if (document.documentElement.classList.contains('theme-solar')) setActiveUniverse('solar');
      else if (document.documentElement.classList.contains('theme-ocean')) setActiveUniverse('ocean');
      else setActiveUniverse('cosmic');
    };
    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, [isOpen]);

  // Lock document scroll when Command Center is open
  useEffect(() => {
    if (isOpen) {
      document.documentElement.classList.add('overflow-hidden');
      document.body.classList.add('overflow-hidden');
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      document.documentElement.classList.remove('overflow-hidden');
      document.body.classList.remove('overflow-hidden');
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    }
    return () => {
      document.documentElement.classList.remove('overflow-hidden');
      document.body.classList.remove('overflow-hidden');
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Teleport handler
  const handleTeleport = (sectionId: string) => {
    onClose();
    setTimeout(() => {
      const targetId = sectionId === 'hero' ? 'home' : sectionId === 'portfolio' ? 'work' : sectionId;
      const el = document.getElementById(sectionId) || document.getElementById(targetId) || document.querySelector(`[id="${sectionId}"]`);
      if (el) {
        const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 70);
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }, 100);
  };

  // Toggle Base Lighting Mode (Daylight vs Midnight)
  const handleToggleLightingMode = (mode: 'daylight' | 'midnight') => {
    if (mode === 'daylight') {
      document.documentElement.classList.add('light-theme', 'light');
      document.body.classList.add('light-theme', 'light');
      setIsLight(true);
      window.dispatchEvent(new CustomEvent('velnora_theme_changed', { detail: 'daylight' }));
    } else {
      document.documentElement.classList.remove('light-theme', 'light');
      document.body.classList.remove('light-theme', 'light');
      setIsLight(false);
      window.dispatchEvent(new CustomEvent('velnora_theme_changed', { detail: 'midnight' }));
    }
  };

  // Switch Color Universe Aesthetic
  const handleSetColorUniverse = (id: string) => {
    setActiveUniverse(id);
    document.documentElement.classList.remove('theme-cyberpunk', 'theme-emerald', 'theme-solar', 'theme-ocean', 'theme-cosmic');
    document.body.classList.remove('theme-cyberpunk', 'theme-emerald', 'theme-solar', 'theme-ocean', 'theme-cosmic');

    document.documentElement.classList.add(`theme-${id}`);
    document.body.classList.add(`theme-${id}`);

    window.dispatchEvent(new CustomEvent('velnora_theme_changed', { detail: id }));
  };

  // Claim Proposal handler connecting Estimator to Proposal Builder
  const handleClaimProposal = () => {
    onClose();
    const serviceMap: Record<string, string> = {
      brand: 'Brand Identity Kit',
      landing: 'Landing Page Design',
      video: 'Reel Editing',
      social: 'Social Media Post',
      growth: 'Premium',
    };
    const targetService = serviceMap[selectedService] || 'Brand Identity Kit';

    window.dispatchEvent(new CustomEvent('velnora_estimator_claimed', {
      detail: {
        service: targetService,
        speed: turnaroundSpeed,
        revisions: revisionsOption,
        estimatedTotal,
      }
    }));

    handleTeleport('contact');
  };

  // Global Keyboard listener for Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredSections = SECTIONS.filter(
    s => s.name.toLowerCase().includes(search.toLowerCase()) || s.desc.toLowerCase().includes(search.toLowerCase())
  );

  // Calculate estimated cost
  const baseService = ESTIMATOR_SERVICES.find(s => s.id === selectedService) || ESTIMATOR_SERVICES[0];
  const speedMultiplier = turnaroundSpeed === 'express' ? 1.35 : 1.0;
  const revisionAddon = revisionsOption === 'unlimited' ? 250 : 0;
  const estimatedTotal = Math.round(baseService.basePrice * speedMultiplier + revisionAddon);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 overflow-hidden"
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        {/* Backdrop blur with radial aura */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl"
        />

        {/* Command Center Modal Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 20 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className={`relative w-full max-w-2xl rounded-3xl overflow-hidden flex flex-col max-h-[85vh] border shadow-2xl transition-all ${
            isLight
              ? 'bg-[#F7F9F8]/98 border-[#DCEDE9] text-[#0A2A2F] shadow-[0_20px_70px_rgba(10,42,47,0.18)]'
              : 'bg-[#0A2A2F]/98 border-[#0F4F4B] text-white shadow-[0_20px_70px_rgba(0,0,0,0.8),0_0_40px_rgba(20,184,166,0.2)]'
          }`}
          style={{ backdropFilter: 'blur(30px)' }}
        >
          {/* Header Search & Title Bar */}
          <div className={`p-4 sm:p-5 border-b flex items-center justify-between gap-3 ${
            isLight ? 'bg-[#DCEDE9]/40 border-[#DCEDE9]' : 'bg-white/[0.02] border-white/10'
          }`}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0F4F4B] to-[#14B8A6] flex items-center justify-center shadow-md shadow-[#14B8A6]/30">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className={`text-sm font-black tracking-tight flex items-center gap-1.5 ${isLight ? 'text-[#0A2A2F]' : 'text-white'}`}>
                  <span>VELNORA</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase border ${
                    isLight ? 'bg-[#DCEDE9] text-[#0A2A2F] border-[#8AA9A1]/40' : 'bg-[#14B8A6]/20 text-[#14B8A6] border-[#14B8A6]/30'
                  }`}>
                    Command Hub
                  </span>
                </h3>
                <p className={`text-[10px] font-semibold ${isLight ? 'text-[#45615D]' : 'text-gray-400'}`}>Press <kbd className={`px-1.5 py-0.5 rounded font-mono text-[9px] ${isLight ? 'bg-slate-200 text-slate-700' : 'bg-white/10 text-gray-300'}`}>ESC</kbd> to exit</p>
              </div>
            </div>

            {/* Mode Switcher Tabs */}
            <div className={`flex items-center gap-1 p-1 rounded-xl border ${
              isLight ? 'bg-slate-100 border-[#DCEDE9]' : 'bg-black/40 border-white/10'
            }`}>
              <button
                onClick={() => setActiveTab('teleport')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'teleport'
                    ? 'bg-[#14B8A6] text-[#0A2A2F] font-black shadow-md shadow-[#14B8A6]/30'
                    : isLight ? 'text-[#45615D] hover:text-[#0A2A2F]' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Teleport</span>
              </button>
              <button
                onClick={() => setActiveTab('calculator')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'calculator'
                    ? 'bg-[#14B8A6] text-[#0A2A2F] font-black shadow-md shadow-[#14B8A6]/30'
                    : isLight ? 'text-[#45615D] hover:text-[#0A2A2F]' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Estimator</span>
              </button>
              <button
                onClick={() => setActiveTab('atmosphere')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'atmosphere'
                    ? 'bg-[#14B8A6] text-[#0A2A2F] font-black shadow-md shadow-[#14B8A6]/30'
                    : isLight ? 'text-[#45615D] hover:text-[#0A2A2F]' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Universe</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                isLight ? 'hover:bg-slate-200/60 text-[#45615D] hover:text-[#0A2A2F]' : 'hover:bg-white/10 text-gray-400 hover:text-white'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* TAB 1: SECTION TELEPORTER */}
          {activeTab === 'teleport' && (
            <div className="flex flex-col flex-1 overflow-hidden">
              <div className={`p-3 border-b ${isLight ? 'bg-slate-50 border-[#DCEDE9]' : 'bg-black/20 border-white/10'}`}>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#14B8A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoFocus
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Warp to section (e.g. Services, Pricing, Case Studies, Contact)..."
                    className={`w-full rounded-xl pl-10 pr-4 py-2.5 text-xs font-medium focus:outline-none transition-all border ${
                      isLight
                        ? 'bg-white border-[#DCEDE9] text-[#0A2A2F] placeholder-slate-400 focus:border-[#14B8A6] focus:ring-1 focus:ring-[#14B8A6]/20'
                        : 'bg-white/5 border-white/10 text-white placeholder-gray-500 focus:border-[#14B8A6]'
                    }`}
                  />
                </div>
              </div>

              <div className="p-3 space-y-1.5 overflow-y-auto max-h-[420px] custom-scrollbar">
                {filteredSections.map((sec) => (
                  <div
                    key={sec.id}
                    onClick={() => handleTeleport(sec.id)}
                    className={`group p-3 rounded-2xl border transition-all duration-200 cursor-pointer flex items-center justify-between ${
                      isLight
                        ? 'bg-white hover:bg-[#DCEDE9]/40 border-[#DCEDE9] hover:border-[#14B8A6] shadow-sm'
                        : 'bg-white/[0.03] hover:bg-gradient-to-r hover:from-[#0F4F4B]/30 hover:to-[#14B8A6]/20 border-white/5 hover:border-[#14B8A6]/40 text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-black font-mono border ${
                        isLight
                          ? 'bg-[#DCEDE9] border-[#8AA9A1]/30 text-[#0A2A2F] group-hover:bg-[#14B8A6] group-hover:text-[#0A2A2F] transition-colors'
                          : 'bg-[#0F4F4B]/40 group-hover:bg-[#14B8A6]/30 border-[#14B8A6]/20 text-[#14B8A6]'
                      }`}>
                        {sec.code}
                      </div>
                      <div>
                        <h4 className={`text-xs font-extrabold flex items-center gap-2 ${
                          isLight ? 'text-[#0A2A2F] group-hover:text-[#0F4F4B]' : 'text-white group-hover:text-[#14B8A6]'
                        }`}>
                          {sec.name}
                        </h4>
                        <p className={`text-[10px] font-medium ${isLight ? 'text-[#45615D]' : 'text-gray-400'}`}>{sec.desc}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#14B8A6] opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>Warp</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: INSTANT PROJECT BUDGET & TIMELINE ESTIMATOR */}
          {activeTab === 'calculator' && (
            <div className="p-5 space-y-5 overflow-y-auto max-h-[460px] custom-scrollbar">
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-[#14B8A6] mb-2">
                  1. Select Scope & Deliverable
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ESTIMATOR_SERVICES.map(svc => (
                    <div
                      key={svc.id}
                      onClick={() => setSelectedService(svc.id)}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                        selectedService === svc.id
                          ? 'bg-[#14B8A6]/10 border-[#14B8A6] shadow-md ring-1 ring-[#14B8A6]'
                          : isLight
                            ? 'bg-white border-[#DCEDE9] hover:border-[#14B8A6]/60'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/20'
                      }`}
                    >
                      <span className={`text-xs font-extrabold ${isLight ? 'text-[#0A2A2F]' : 'text-white'}`}>{svc.name}</span>
                      <div className={`flex items-center justify-between mt-2 pt-2 border-t text-[10px] ${isLight ? 'border-[#DCEDE9]' : 'border-white/10'}`}>
                        <span className="text-[#14B8A6] font-black">${svc.basePrice}</span>
                        <span className={`flex items-center gap-1 ${isLight ? 'text-[#45615D]' : 'text-gray-400'}`}>
                          <Clock className="w-3 h-3" /> {svc.time}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Speed & Revisions */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-widest text-[#14B8A6] mb-1.5">
                    2. Turnaround Velocity
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setTurnaroundSpeed('standard')}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        turnaroundSpeed === 'standard'
                          ? 'bg-[#14B8A6] text-[#0A2A2F] border-[#14B8A6] shadow-sm font-extrabold'
                          : isLight ? 'bg-slate-100 border-[#DCEDE9] text-[#0A2A2F]' : 'bg-white/[0.02] border-white/10 text-gray-400'
                      }`}
                    >
                      Standard
                    </button>
                    <button
                      onClick={() => setTurnaroundSpeed('express')}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        turnaroundSpeed === 'express'
                          ? 'bg-gradient-to-r from-[#0F4F4B] to-[#14B8A6] border-[#14B8A6] text-white shadow-md shadow-[#14B8A6]/20 font-extrabold'
                          : isLight ? 'bg-slate-100 border-[#DCEDE9] text-[#0A2A2F]' : 'bg-white/[0.02] border-white/10 text-gray-400'
                      }`}
                    >
                      ⚡ Express
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-widest text-[#14B8A6] mb-1.5">
                    3. Revision Rounds
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setRevisionsOption('standard')}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        revisionsOption === 'standard'
                          ? 'bg-[#14B8A6] text-[#0A2A2F] border-[#14B8A6] shadow-sm font-extrabold'
                          : isLight ? 'bg-slate-100 border-[#DCEDE9] text-[#0A2A2F]' : 'bg-white/[0.02] border-white/10 text-gray-400'
                      }`}
                    >
                      2 Rounds
                    </button>
                    <button
                      onClick={() => setRevisionsOption('unlimited')}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        revisionsOption === 'unlimited'
                          ? 'bg-[#14B8A6] text-[#0A2A2F] border-[#14B8A6] shadow-sm font-extrabold'
                          : isLight ? 'bg-slate-100 border-[#DCEDE9] text-[#0A2A2F]' : 'bg-white/[0.02] border-white/10 text-gray-400'
                      }`}
                    >
                      ✨ Unlimited
                    </button>
                  </div>
                </div>
              </div>

              {/* Estimate Calculation Outcome Banner */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                isLight
                  ? 'bg-[#DCEDE9]/50 border-[#DCEDE9]'
                  : 'bg-gradient-to-br from-[#0F4F4B]/40 via-[#0A2A2F] to-[#0A2A2F] border-[#14B8A6]/30'
              }`}>
                <div>
                  <span className={`text-[10px] font-extrabold uppercase tracking-widest ${isLight ? 'text-[#45615D]' : 'text-gray-400'}`}>Estimated Investment:</span>
                  <div className="text-2xl sm:text-3xl font-black text-[#14B8A6]">
                    ${estimatedTotal.toLocaleString()}
                  </div>
                </div>
                <button
                  onClick={handleClaimProposal}
                  className="px-4 py-2.5 rounded-xl bg-[#14B8A6] hover:bg-[#0F4F4B] text-[#0A2A2F] hover:text-white font-extrabold text-xs shadow-lg shadow-[#14B8A6]/30 hover:scale-105 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <span className="font-black">Claim Proposal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: VISUAL UNIVERSE & ATMOSPHERE SWITCHER */}
          {activeTab === 'atmosphere' && (
            <div className="p-5 space-y-5 overflow-y-auto max-h-[460px] custom-scrollbar">
              {/* 1. Base Lighting Mode Switcher */}
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-[#14B8A6] mb-2">
                  1. Base Lighting Mode:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handleToggleLightingMode('daylight')}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                      isLight
                        ? 'bg-[#14B8A6] text-[#0A2A2F] border-[#14B8A6] shadow-md ring-2 ring-[#14B8A6]/40'
                        : isLight ? 'bg-white border-[#DCEDE9]' : 'bg-white/[0.03] border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className={`p-2 rounded-xl border ${isLight ? 'bg-white/30 border-white/40 text-[#0A2A2F]' : 'bg-white/5 border-white/10 text-amber-400'}`}>
                      <Sun className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <h4 className="text-xs font-black">Solar Daylight</h4>
                      <p className={`text-[10px] ${isLight ? 'text-[#0A2A2F]/80 font-bold' : 'text-gray-400'}`}>Clean Luminous Mode</p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleToggleLightingMode('midnight')}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                      !isLight
                        ? 'bg-[#14B8A6] text-[#0A2A2F] border-[#14B8A6] shadow-md ring-2 ring-[#14B8A6]/40'
                        : 'bg-white border-[#DCEDE9] hover:border-[#14B8A6] text-[#0A2A2F]'
                    }`}
                  >
                    <div className={`p-2 rounded-xl border ${!isLight ? 'bg-[#0A2A2F]/30 border-[#0A2A2F]/40 text-[#0A2A2F]' : 'bg-slate-100 border-[#DCEDE9] text-[#14B8A6]'}`}>
                      <Moon className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <h4 className="text-xs font-black">Midnight Space</h4>
                      <p className={`text-[10px] ${!isLight ? 'text-[#0A2A2F]/80 font-bold' : 'text-[#45615D]'}`}>Cosmic Dark Mode</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* 2. Color Universe & Aesthetic Accents */}
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-[#14B8A6] mb-2">
                  2. Color Universe & Aesthetic Palette:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {COLOR_UNIVERSES.map(atm => (
                    <div
                      key={atm.id}
                      onClick={() => handleSetColorUniverse(atm.id)}
                      className={`p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex items-start gap-3 select-none ${
                        activeUniverse === atm.id
                          ? isLight
                            ? 'bg-[#DCEDE9]/80 border-[#14B8A6] shadow-md ring-2 ring-[#14B8A6]/40'
                            : 'bg-gradient-to-br from-[#0F4F4B]/40 to-transparent border-[#14B8A6] shadow-md shadow-[#14B8A6]/20 ring-2 ring-[#14B8A6]/40'
                          : isLight
                            ? 'bg-white border-[#DCEDE9] hover:border-[#14B8A6]'
                            : 'bg-white/[0.03] border-white/10 hover:border-[#14B8A6]/40 hover:-translate-y-0.5'
                      }`}
                    >
                      <div className={`text-xl p-2 rounded-xl border flex items-center justify-center ${
                        isLight ? 'bg-slate-100 border-[#DCEDE9]' : 'bg-white/5 border-white/10'
                      }`}>
                        {atm.icon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className={`text-xs font-black ${isLight ? 'text-[#0A2A2F]' : 'text-white'}`}>{atm.name}</h4>
                          {activeUniverse === atm.id && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#14B8A6]" />
                          )}
                        </div>
                        <p className={`text-[10px] font-medium mt-0.5 ${isLight ? 'text-[#45615D]' : 'text-gray-400'}`}>{atm.desc}</p>
                        <div className={`w-full h-1 rounded-full bg-gradient-to-r ${atm.colors} mt-2 opacity-80`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Footer Quick Shortcuts */}
          <div className={`p-3.5 px-5 border-t flex items-center justify-between text-[10px] font-medium ${
            isLight ? 'bg-slate-50 border-[#DCEDE9] text-[#45615D]' : 'bg-black/40 border-white/10 text-gray-400'
          }`}>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1"><kbd className={`px-1.5 py-0.5 rounded ${isLight ? 'bg-slate-200 text-slate-800' : 'bg-white/10 text-gray-300'}`}>↑</kbd><kbd className={`px-1.5 py-0.5 rounded ${isLight ? 'bg-slate-200 text-slate-800' : 'bg-white/10 text-gray-300'}`}>↓</kbd> Navigate</span>
              <span className="flex items-center gap-1"><kbd className={`px-1.5 py-0.5 rounded ${isLight ? 'bg-slate-200 text-slate-800' : 'bg-white/10 text-gray-300'}`}>↵</kbd> Select</span>
            </div>
            <span className="text-[#14B8A6] font-black">VELNORA STUDIO ENGINE 2.0</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
