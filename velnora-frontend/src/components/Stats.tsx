'use client';
import { useRef, useState, useEffect } from 'react';
import { motion, useInView } from 'framer-motion';
import { useCountUp } from '@/hooks/useCountUp';
import { ShieldCheck, Zap, MessageSquare, Clock, CheckCircle2, ArrowDown, Sparkles } from 'lucide-react';
import TiltCard3D from './3d/TiltCard3D';

const STATS = [
  { label: 'Growth Services', displayVal: '6', suffix: 'SUITE', prefix: '', sub: 'SEO, Web Dev, Ads, Content & Data', badge: 'Complete Offerings' },
  { label: 'Fast Sprint Turnaround', displayVal: '48', suffix: 'h', prefix: '', sub: 'Rapid first drafts & iterative execution', badge: 'Rapid Execution' },
  { label: 'Client Portal Transparency', displayVal: '100', suffix: '%', prefix: '', sub: 'Real-time project tracking & 1-click approvals', badge: 'Full Visibility' },
  { label: 'Zero Lock-in Contracts', displayVal: '0', suffix: 'RISK', prefix: '', sub: '100% IP ownership & month-to-month agility', badge: 'Full Control' },
];

const TRUST_PILLARS = [
  { icon: ShieldCheck, text: '100% IP & Source Ownership' },
  { icon: Zap, text: '48-72h Fast Sprint Turnaround' },
  { icon: MessageSquare, text: 'Dedicated Client Workspace' },
  { icon: Clock, text: 'No Long-Term Lock-in Contracts' },
];

function StatCard({ label, displayVal, suffix, prefix, sub, badge, index, isLight }: typeof STATS[0] & { index: number; isLight: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const numVal = parseInt(displayVal, 10);
  const isNumber = !isNaN(numVal);
  const { count, startCount } = useCountUp(isNumber ? numVal : 0);
  if (inView && isNumber) startCount();

  const formattedValue = isNumber ? count : displayVal;

  const scrollToServices = (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.querySelector('#services');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <TiltCard3D className="w-full h-full">
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: index * 0.1 }}
        onClick={scrollToServices}
        className="relative group text-center p-5 sm:p-6 rounded-2xl glass-3d-card overflow-hidden h-full flex flex-col items-center justify-between min-h-[185px] border border-[#DCEDE9] dark:border-[#285653] hover:border-[#14B8A6]/50 transition-all shadow-md cursor-pointer"
      >
        {/* Stat color bleed */}
        <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-[radial-gradient(circle,rgba(20,184,166,0.15)_0%,transparent_70%)] blur-xl pointer-events-none group-hover:bg-[radial-gradient(circle,rgba(20,184,166,0.25)_0%,transparent_70%)] transition-all duration-500" />

        <div className="flex-1 flex flex-col items-center justify-center py-1">
          <motion.div
            initial={{ scale: 1 }}
            animate={inView ? { scale: [1, 1.05, 1] } : {}}
            transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
            className={`relative z-10 text-4xl sm:text-5xl lg:text-6xl font-bold leading-none translate-z-30 font-display ${
              isLight
                ? 'text-[#0A2A2F]'
                : 'text-[#F7F9F8]'
            }`}
          >
            {prefix}{formattedValue}<span className="text-xl sm:text-2xl lg:text-3xl ml-1 text-[#14B8A6] font-bold">{suffix}</span>
          </motion.div>
          <div className="flex items-center gap-1 mt-1.5 text-[10px] text-[#14B8A6] font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-3 h-3 text-[#14B8A6] shrink-0" />
            <span>{badge}</span>
          </div>
        </div>

        <div className="pt-2 border-t border-[#DCEDE9] dark:border-white/10 w-full flex flex-col items-center justify-center">
          <span className={`relative z-10 text-xs sm:text-sm uppercase tracking-wider font-bold text-center translate-z-10 leading-tight ${
            isLight ? 'text-slate-900 font-bold' : 'text-[#F7F9F8] font-bold'
          }`}>
            {label}
          </span>
          <span className={`text-[10px] mt-0.5 font-normal ${isLight ? 'text-slate-500' : 'text-[#DCEDE9]'}`}>
            {sub}
          </span>
        </div>
      </motion.div>
    </TiltCard3D>
  );
}

export default function Stats() {
  const [isLight, setIsLight] = useState(false);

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

  const scrollToServices = (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.querySelector('#services');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="stats" className="py-14 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Live Operations Activity Ticker Banner */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left ${
            isLight
              ? 'bg-[#DCEDE9]/40 border-[#DCEDE9] text-[#0A2A2F] shadow-sm'
              : 'bg-[#0F4F4B]/30 border-[#285653] text-[#DCEDE9] shadow-md'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#14B8A6] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#14B8A6]"></span>
            </span>
            <div className="text-xs font-bold tracking-wide flex items-center gap-1.5">
              <span className="text-[#14B8A6]">VELNORA ENGINE:</span>
              <span className={isLight ? 'text-slate-900 font-bold' : 'text-[#F7F9F8]'}>Ready To Onboard Your Next Growth Campaign</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <span className={isLight ? 'text-slate-600' : 'text-[#DCEDE9]'}>Sprint Turnaround: <strong className="text-[#14B8A6]">48-72h</strong></span>
            <span className="hidden md:inline text-gray-500">&bull;</span>
            <span className={isLight ? 'text-slate-600' : 'text-[#DCEDE9]'}>Remote &amp; Worldwide</span>
          </div>
        </motion.div>

        {/* 4 Stat Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 items-stretch">
          {STATS.map((s, i) => <StatCard key={s.label} {...s} index={i} isLight={isLight} />)}
        </div>

        {/* Trust & Verification Pillars Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
          {TRUST_PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={idx}
                className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-center transition-all ${
                  isLight
                    ? 'bg-white border-[#DCEDE9] text-slate-700'
                    : 'bg-[#0F4F4B]/20 border-[#285653] text-[#DCEDE9] hover:border-[#14B8A6]/30'
                }`}
              >
                <Icon className="w-4 h-4 text-[#14B8A6] shrink-0" />
                <span className="text-[11px] font-semibold">{pillar.text}</span>
              </div>
            );
          })}
        </div>

        {/* Scroll Down to Services Prompt */}
        <div className="text-center pt-2">
          <a
            href="#services"
            onClick={scrollToServices}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#14B8A6] hover:text-[#2dd4bf] transition-colors group cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#14B8A6] group-hover:rotate-12 transition-transform" />
            <span>Explore All Agency Services Below</span>
            <motion.div
              animate={{ y: [0, 4, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              <ArrowDown className="w-4 h-4 text-[#14B8A6]" />
            </motion.div>
          </a>
        </div>
      </div>
    </section>
  );
}
