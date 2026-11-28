'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, Users, Zap, BarChart3, ShieldCheck, Sparkles, Target, Laptop } from 'lucide-react';
import TiltCard3D from './TiltCard3D';

const VERTICAL_TABS = [
  { id: 'seo', label: 'SEO & Content', icon: TrendingUp, metric1: '+180%', metric1Sub: 'Organic Traffic', metric2: '#1 Ranked', metric2Sub: 'Search Terms', sparkline: [25, 40, 35, 60, 70, 85, 95, 100] },
  { id: 'paid', label: 'Paid Media', icon: Target, metric1: '4.2x', metric1Sub: 'Verified ROAS', metric2: '$2M+', metric2Sub: 'Ad Spend Managed', sparkline: [40, 50, 45, 65, 80, 75, 90, 98] },
  { id: 'web', label: 'Web Design', icon: Laptop, metric1: '-60%', metric1Sub: 'Bounce Rate', metric2: '3x', metric2Sub: 'Conversion Lift', sparkline: [20, 35, 50, 45, 70, 80, 85, 95] },
];

export default function Hero3DWidget() {
  const [activeTabId, setActiveTabId] = useState('seo');
  const activeTab = VERTICAL_TABS.find(t => t.id === activeTabId) || VERTICAL_TABS[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.9, duration: 0.8 }}
      className="mt-12 max-w-4xl mx-auto w-full px-4"
    >
      <TiltCard3D maxTiltX={8} maxTiltY={8} scaleOnHover={1.02} glowColor="rgba(147, 51, 234, 0.35)">
        <div className="glass-3d-card p-6 sm:p-8 rounded-3xl border border-white/15 relative overflow-hidden backdrop-blur-2xl">
          {/* Subtle Ambient Radial Color Bleed */}
          <div className="absolute -top-20 -right-20 w-60 h-60 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

          {/* Top Header Bar with Live Indicator & Interactive Tabs */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 mb-6 border-b border-white/10 gap-4 [transform-style:preserve-3d]">
            <div className="flex items-center gap-3 translate-z-20">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0F4F4B] to-[#14B8A6] flex items-center justify-center text-white shadow-lg">
                <Zap className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 font-display">
                  VELNORA Growth Suite v2.4
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-mono-data">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    LIVE
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-gray-400 font-medium">Real-time revenue & performance telemetry</div>
              </div>
            </div>

            {/* Interactive Vertical Selector Tabs */}
            <div className="flex items-center gap-1 bg-slate-200/60 dark:bg-white/5 p-1 rounded-2xl border border-white/10 translate-z-20 self-stretch sm:self-auto">
              {VERTICAL_TABS.map(tab => {
                const TabIcon = tab.icon;
                const isActive = tab.id === activeTabId;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTabId(tab.id)}
                    className={`flex-1 sm:flex-initial flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all duration-200 ${
                      isActive
                        ? 'bg-[#14B8A6] text-[#0A2A2F] shadow-md font-black'
                        : 'text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic 3 Metrics Display Grid */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 [transform-style:preserve-3d]"
            >
              {/* Metric 1 */}
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-white/5 border border-[#14B8A6]/20 text-left translate-z-30 hover:translate-z-40 transition-transform duration-300">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-gray-400 mb-1">
                  <span>{activeTab.metric1Sub}</span>
                  <TrendingUp className="w-4 h-4 text-[#14B8A6]" />
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white font-mono-data flex items-baseline gap-1">
                  {activeTab.metric1}
                  <span className="text-xs text-[#14B8A6] font-bold font-sans">Quarterly</span>
                </div>
                {/* Mini Sparkline Bar */}
                <div className="mt-3 flex items-end gap-1 h-6">
                  {activeTab.sparkline.map((val, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ height: 0 }}
                      animate={{ height: `${val}%` }}
                      transition={{ delay: idx * 0.04, duration: 0.3 }}
                      className="flex-1 bg-gradient-to-t from-[#0F4F4B] to-[#14B8A6] rounded-t"
                    />
                  ))}
                </div>
              </div>

              {/* Metric 2 */}
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-white/5 border border-cyan-500/20 text-left translate-z-30 hover:translate-z-40 transition-transform duration-300">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-gray-400 mb-1">
                  <span>{activeTab.metric2Sub}</span>
                  <BarChart3 className="w-4 h-4 text-cyan-500" />
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white font-mono-data flex items-baseline gap-1">
                  {activeTab.metric2}
                  <span className="text-xs text-cyan-500 font-bold font-sans">Verified</span>
                </div>
                {/* Progress Line */}
                <div className="mt-4 w-full bg-slate-200 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '88%' }}
                    transition={{ delay: 0.1, duration: 0.6 }}
                    className="h-full bg-gradient-to-r from-cyan-400 to-blue-600 rounded-full"
                  />
                </div>
                <div className="mt-2 text-[10px] text-slate-500 dark:text-gray-400 font-mono-data font-semibold">88% target benchmark reached</div>
              </div>

              {/* Metric 3 */}
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-white/5 border border-[#14B8A6]/20 text-left translate-z-30 hover:translate-z-40 transition-transform duration-300">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-gray-400 mb-1">
                  <span>Active Client Retainers</span>
                  <Users className="w-4 h-4 text-[#14B8A6]" />
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white font-mono-data flex items-baseline gap-1">
                  50+
                  <span className="text-xs text-[#14B8A6] font-bold font-sans">Brands Scaled</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex -space-x-1.5 overflow-hidden">
                    <div className="w-6 h-6 rounded-full ring-2 ring-[#0F4F4B] bg-[#0F4F4B] text-[9px] font-extrabold text-[#DCEDE9] flex items-center justify-center font-mono-data shrink-0">SC</div>
                    <div className="w-6 h-6 rounded-full ring-2 ring-[#0F4F4B] bg-[#14B8A6] text-[9px] font-extrabold text-[#0A2A2F] flex items-center justify-center font-mono-data shrink-0">MR</div>
                    <div className="w-6 h-6 rounded-full ring-2 ring-[#0F4F4B] bg-[#8AA9A1] text-[9px] font-extrabold text-[#0A2A2F] flex items-center justify-center font-mono-data shrink-0">PS</div>
                  </div>
                  <span className="text-[11px] font-bold text-slate-700 dark:text-gray-300 font-display">100% Retention</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </TiltCard3D>
    </motion.div>
  );
}
