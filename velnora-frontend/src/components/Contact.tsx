'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, CheckCircle, AlertCircle, Sparkles, Target, Layers, Check, ArrowLeft, ArrowRight, ShieldCheck, KeyRound, UserCheck, Calculator, Zap } from 'lucide-react';
import Link from 'next/link';
import AnimatedSection from '@/components/ui/AnimatedSection';
import { contactApi, getEffectivePrice, pricingApi, PricingItem } from '@/lib/api';
import InquiryVerification from '@/components/InquiryVerification';

const GOALS = [
  { id: 'brand', title: 'Brand Scaling & Awareness', desc: 'Increase visibility and reach new audiences online.', icon: Sparkles },
  { id: 'leads', title: 'High-Quality Lead Gen', desc: 'Drive qualified prospects and increase sales conversion.', icon: Target },
  { id: 'identity', title: 'Identity & Rebranding', desc: 'Elevate visual identity, logos, and design assets.', icon: Layers },
  { id: 'social', title: 'Social Engagement', desc: 'Build a loyal community and boost organic interactions.', icon: Send },
];

const REGIONS = [
  'India',
  'United States / Global',
  'United Kingdom',
  'Europe',
  'Canada',
  'Australia',
  'United Arab Emirates',
  'Singapore & Asia Pacific',
  'Other Region',
];

const REGION_BUDGETS: Record<string, string[]> = {
  'India': ['₹1,000 – ₹10,000 / mo', '₹10,000 – ₹25,000 / mo', '₹25,000 – ₹50,000 / mo', '₹50,000+ / mo', 'Not sure yet'],
  'United States / Global': ['$50 – $250 / mo', '$250 – $500 / mo', '$500 – $1,000 / mo', '$1,000+ / mo', 'Not sure yet'],
  'United Kingdom': ['£40 – £200 / mo', '£200 – £400 / mo', '£400 – £800 / mo', '£800+ / mo', 'Not sure yet'],
  'Europe': ['€45 – €220 / mo', '€220 – €450 / mo', '€450 – €900 / mo', '€900+ / mo', 'Not sure yet'],
  'Canada': ['$60 – $300 CAD / mo', '$300 – $600 CAD / mo', '$600 – $1,200 CAD / mo', '$1,200+ CAD / mo', 'Not sure yet'],
  'Australia': ['$70 – $350 AUD / mo', '$350 – $700 AUD / mo', '$700 – $1,400 AUD / mo', '$1,400+ AUD / mo', 'Not sure yet'],
  'United Arab Emirates': ['180 – 900 AED / mo', '900 – 1,800 AED / mo', '1,800 – 3,600 AED / mo', '3,600+ AED / mo', 'Not sure yet'],
  'Singapore & Asia Pacific': ['$65 – $320 SGD / mo', '$320 – $650 SGD / mo', '$650 – $1,300 SGD / mo', '$1,300+ SGD / mo', 'Not sure yet'],
  'Other Region': ['$50 – $250 / mo', '$250 – $500 / mo', '$500 – $1,000 / mo', '$1,000+ / mo', 'Not sure yet'],
};

const TIMELINES = [
  'Standard (2–4 weeks)',
  'ASAP (Within 1–2 weeks)',
  'Flexible (1–2 months)',
  'Planning for Next Quarter',
  'Not decided yet',
];

export default function Contact() {
  const [step, setStep] = useState(1);
  const [selectedGoal, setSelectedGoal] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [captchaToken, setCaptchaToken] = useState('');
  const [form, setForm] = useState({ name: '', email: '', company: '', region: 'India', budget: '', timeline: 'Standard (2–4 weeks)', message: '' });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [servicesList, setServicesList] = useState<PricingItem[]>([]);
  const [serviceTypeFilter, setServiceTypeFilter] = useState<'onetime' | 'monthly' | 'all'>('onetime');
  const [isServicesScrollActive, setIsServicesScrollActive] = useState(false);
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

  // Listen for Estimator claimed proposals from Studio Command Center
  useEffect(() => {
    const handleClaimed = (e: any) => {
      const data = e.detail;
      if (data?.service) {
        setSelectedServices(prev => Array.from(new Set([...prev, data.service])));
        setCaptchaToken('');
        setStep(2);
      }
    };
    window.addEventListener('velnora_estimator_claimed', handleClaimed);
    return () => window.removeEventListener('velnora_estimator_claimed', handleClaimed);
  }, []);

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.toLowerCase().includes('kolkata') || tz.toLowerCase().includes('calcutta') || tz.toLowerCase().includes('asia/kolkata') || tz.toLowerCase().includes('india')) {
        setForm(f => ({ ...f, region: 'India' }));
      } else if (tz.toLowerCase().includes('london') || tz.toLowerCase().includes('europe/london')) {
        setForm(f => ({ ...f, region: 'United Kingdom' }));
      } else if (tz.toLowerCase().includes('europe')) {
        setForm(f => ({ ...f, region: 'Europe' }));
      } else {
        setForm(f => ({ ...f, region: 'United States / Global' }));
      }
    } catch (err) {
      console.warn('Timezone detection error:', err);
    }
  }, []);

  const activeBudgets = REGION_BUDGETS[form.region] || REGION_BUDGETS['United States / Global'];

  useEffect(() => {
    async function loadServices() {
      try {
        const data = await pricingApi.list();
        const unique: PricingItem[] = [];
        const seen = new Set<string>();
        for (const item of (data || [])) {
          if (!seen.has(item.name)) {
            seen.add(item.name);
            unique.push(item);
          }
        }
        setServicesList(unique);
      } catch (err) {
        console.warn('Failed to load services for wizard:', err);
      }
    }
    loadServices();
  }, []);

  // Calculate live estimated budget from selected services
  const calculatedEstimatedBudget = servicesList
    .filter(s => selectedServices.includes(s.name))
    .reduce((sum, service) => sum + getEffectivePrice(service), 0);

  const handleServiceToggle = (name: string) => {
    setSelectedServices(prev =>
      prev.includes(name) ? prev.filter(s => s !== name) : [...prev, name]
    );
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const nextStep = () => {
    if (step === 1 && !selectedGoal) {
      setError('Please select your primary growth goal to proceed.');
      return;
    }
    setError('');
    setStep(s => s + 1);
  };

  const prevStep = () => {
    setCaptchaToken('');
    setError('');
    setStep(s => s - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captchaToken || status === 'loading') return;
    if (!form.name || !form.email) {
      setError('Name and Email are required.');
      return;
    }

    setStatus('loading');
    setCaptchaToken('');
    setError('');

    // Combine wizard choices into rich message details
    const chosenGoal = GOALS.find(g => g.id === selectedGoal)?.title || 'Not specified';
    const chosenServicesStr = selectedServices.length > 0 ? selectedServices.join(', ') : 'None selected';
    const estBudgetStr = calculatedEstimatedBudget > 0 ? `₹${calculatedEstimatedBudget.toLocaleString('en-IN')} (Calculated base sum)` : form.budget || 'Custom';
    
    const compiledMessage = `
[Interactive Proposal Wizard Submission]
Primary Business Goal: ${chosenGoal}
Services of Interest: ${chosenServicesStr}
Estimated Scope Budget: ${estBudgetStr}

User Requirements:
${form.message || 'No additional comments provided.'}
    `.trim();

    try {
      await contactApi.submit({
        name: form.name,
        email: form.email,
        company: form.company,
        region: form.region,
        timeline: form.timeline,
        budget: form.budget || (calculatedEstimatedBudget > 0 ? `₹${calculatedEstimatedBudget.toLocaleString('en-IN')}` : 'Not specified'),
        message: compiledMessage,
        turnstile_token: captchaToken,
      });
      setStatus('success');
    } catch {
      setError('We could not send your inquiry. Please try again or email hello@velnora.studio.');
      setStatus('error');
    }
  };

  const currentGoalDesc = GOALS.find(g => g.id === selectedGoal);

  return (
    <section id="contact" className="agency-panel agency-contact" aria-labelledby="contact-title">
      <div className="agency-container agency-split">
        <div className="agency-contact-header" data-entrance="heading">
          <p className="agency-label">Contact</p>
          <h2 id="contact-title" className="agency-heading">Tell us what you’re building.</h2>
          <p className="agency-contact-summary">Tell us what you want to achieve. We’ll use your goals, timing, and budget to shape the first conversation.</p>
          <div className="agency-contact-direct">
            <p>Prefer email?</p>
            <a className="agency-text-link" href="mailto:hello@velnora.studio">hello@velnora.studio <ArrowRight size={17} aria-hidden="true" /></a>
          </div>
        </div>

        <AnimatedSection className="min-w-0" direction="none">
          <div className="agency-contact-form">
            
            {/* Step Progress Indicator */}
            {status !== 'success' && (
              <div className="flex items-center justify-between relative mb-8 max-w-md mx-auto">
                <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 w-full bg-slate-200 dark:bg-white/10" />
                <div
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-[#14B8A6] transition-all duration-500"
                  style={{ width: `${((step - 1) / 2) * 100}%` }}
                />

                {[1, 2, 3].map((s) => (
                  <button
                    key={s}
                    aria-label={'Step ' + s}
                    aria-current={s === step ? 'step' : undefined}
                    disabled={status === 'loading' || (s > step && !selectedGoal)}
                    onClick={() => {
                      if (s !== step) setCaptchaToken('');
                      setStep(s);
                    }}
                    className={`relative z-10 w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center border transition-all ${s === step
                        ? 'bg-[#14B8A6] text-[#0A2A2F] border-[#14B8A6] shadow-[0_0_16px_rgba(20,184,166,0.5)] scale-110'
                        : s < step
                          ? 'bg-[#0F4F4B] text-white border-[#14B8A6]'
                          : isLight ? 'bg-slate-100 text-slate-500 border-slate-300' : 'bg-black/60 text-gray-400 border-white/10'
                      }`}
                  >
                    {s < step ? <Check className="w-4 h-4 text-[#14B8A6] stroke-[3.5]" /> : <span className={s === step ? 'text-[#0A2A2F] font-bold' : ''}>{s}</span>}
                  </button>
                ))}
              </div>
            )}

            {/* SUCCESS STATE WITH ACCOUNT PROVISIONING BREAKDOWN */}
            {status === 'success' ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-6 space-y-6"
              >
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                    <CheckCircle className="w-8 h-8 text-emerald-400 animate-pulse" />
                  </div>
                  <h3 className={`text-2xl sm:text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Project Scope Submitted!
                  </h3>
                  <p className={`text-sm max-w-lg mx-auto ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                    Thank you, <strong className={isLight ? 'text-[#0F4F4B]' : 'text-[#DCEDE9]'}>{form.name}</strong>. Your custom growth proposal has been submitted to the Velnora management pipeline.
                  </p>
                </div>

                {/* Account Provisioning Notice Card */}
                <div className={`p-6 rounded-2xl border space-y-4 ${
                  isLight
                    ? 'bg-purple-50/80 border-purple-200 text-slate-800'
                    : 'bg-purple-950/20 border-purple-500/30 text-gray-200'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-purple-500" />
                    <h4 className={`text-base font-extrabold ${isLight ? 'text-[#0A2A2F]' : 'text-white'}`}>
                      What Happens Next (Lead Approval &amp; Client Access)
                    </h4>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 text-xs">
                    <div className={`p-4 rounded-xl border ${isLight ? 'bg-white border-purple-100' : 'bg-black/30 border-white/5'}`}>
                      <div className="flex items-center gap-2 text-purple-400 font-bold mb-1.5">
                        <UserCheck className="w-4 h-4 text-purple-500" />
                        <span>1. Admin Review</span>
                      </div>
                      <p className={isLight ? 'text-slate-600' : 'text-gray-400'}>
                        Management reviews your scope and confirms budget parameters.
                      </p>
                    </div>

                    <div className={`p-4 rounded-xl border ${isLight ? 'bg-white border-purple-100' : 'bg-black/30 border-white/5'}`}>
                      <div className="flex items-center gap-2 text-cyan-400 font-bold mb-1.5">
                        <KeyRound className="w-4 h-4 text-cyan-500" />
                        <span>2. Account Created</span>
                      </div>
                      <p className={isLight ? 'text-slate-600' : 'text-gray-400'}>
                        Upon approval, your official <strong>Client ID</strong> &amp; <strong>Username</strong> are auto-generated.
                      </p>
                    </div>

                    <div className={`p-4 rounded-xl border ${isLight ? 'bg-white border-purple-100' : 'bg-black/30 border-white/5'}`}>
                      <div className="flex items-center gap-2 text-emerald-400 font-bold mb-1.5">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        <span>3. Credentials Emailed</span>
                      </div>
                      <p className={isLight ? 'text-slate-600' : 'text-gray-400'}>
                        Your <strong>Temporary Password</strong> will be dispatched to <strong>{form.email}</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                    <span className={isLight ? 'text-slate-500' : 'text-gray-400'}>
                      Estimated Review Window: <strong>Within 12 Hours</strong>
                    </span>
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 text-white font-bold hover:bg-purple-500 transition-all shadow-md"
                    >
                      Go to Client Portal Login <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                <div className="text-center pt-2">
                  <button
                    onClick={() => { setStep(1); setSelectedGoal(''); setSelectedServices([]); setStatus('idle'); }}
                    className="px-6 py-2.5 rounded-xl border text-xs font-bold text-purple-500 hover:text-purple-400 transition-all"
                  >
                    Configure Another Scope
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="space-y-8">
                {/* STEP 1: Select Goal */}
                {step === 1 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div>
                      <h4 className={`text-lg font-black mb-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        Step 1: What is your primary business goal?
                      </h4>
                      <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-gray-300'}`}>
                        Select the objective that matches your current campaign strategy.
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      {GOALS.map((g) => {
                        const IconComponent = g.icon;
                        const isSelected = selectedGoal === g.id;
                        return (
                          <button
                            type="button" aria-pressed={isSelected} key={g.id}
                            onClick={() => { setSelectedGoal(g.id); setError(''); }}
                            className={`p-5 rounded-2xl border cursor-pointer transition-colors text-left flex items-start gap-4 ${
                              isSelected
                                ? 'border-[#14B8A6] bg-[#0F4F4B]/30 shadow-[0_0_20px_rgba(20,184,166,0.25)] ring-1 ring-[#14B8A6]/40'
                                : isLight
                                  ? 'border-[#DCEDE9] bg-slate-50/80 hover:border-[#14B8A6]/50'
                                  : 'border-[#285653] bg-[#0F4F4B]/20 hover:bg-[#0F4F4B]/40 hover:border-[#14B8A6]/40'
                            }`}
                          >
                            <span className={`p-2.5 rounded-xl ${isSelected ? 'bg-[#14B8A6] text-[#0A2A2F]' : isLight ? 'bg-[#DCEDE9] text-[#0A2A2F]' : 'bg-[#0F4F4B] text-[#14B8A6]'}`}>
                              <IconComponent className="w-5 h-5" />
                            </span>
                            <span>
                              <span className={`font-bold text-sm mb-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>{g.title}</span>
                              <span className={`block text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-[#DCEDE9]'}`}>{g.desc}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* STEP 2: Choose Services with Live Estimated Budget & Segmented Type Switcher */}
                {step === 2 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className={`text-lg font-black mb-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          Step 2: Which services/assets do you need?
                        </h4>
                        <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-gray-300'} font-semibold`}>
                          Pick deliverables from one-time assets or monthly retainers.
                        </p>
                      </div>

                      {/* Live Estimated Budget Badge */}
                      {calculatedEstimatedBudget > 0 && (
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#0F4F4B]/30 border border-[#14B8A6]/40 text-[#14B8A6] text-xs font-bold self-start sm:self-auto shadow-sm">
                          <Calculator className="w-4 h-4 text-[#14B8A6]" />
                          <span>Est. Investment: ₹{calculatedEstimatedBudget.toLocaleString('en-IN')}</span>
                        </div>
                      )}
                    </div>

                    {/* Compact Segmented Switcher for One-Time vs Monthly */}
                    <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0F4F4B]/30 border border-slate-200 dark:border-[#285653] w-fit">
                      <button
                        type="button"
                        onClick={() => setServiceTypeFilter('onetime')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer select-none ${
                          serviceTypeFilter === 'onetime'
                            ? 'bg-[#14B8A6] text-[#0A2A2F] shadow-sm font-bold'
                            : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-[#DCEDE9] hover:text-white'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>One-Time Deliverables</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold ${serviceTypeFilter === 'onetime' ? 'bg-[#0A2A2F]/20 text-[#0A2A2F]' : isLight ? 'bg-slate-200 text-slate-700' : 'bg-white/10'}`}>
                          {servicesList.filter(s => s.category !== 'monthly').length || 8}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setServiceTypeFilter('monthly')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer select-none ${
                          serviceTypeFilter === 'monthly'
                            ? 'bg-[#14B8A6] text-[#0A2A2F] shadow-sm font-bold'
                            : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-[#DCEDE9] hover:text-white'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Monthly Retainers</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold ${serviceTypeFilter === 'monthly' ? 'bg-[#0A2A2F]/20 text-[#0A2A2F]' : isLight ? 'bg-slate-200 text-slate-700' : 'bg-white/10'}`}>
                          {servicesList.filter(s => s.category === 'monthly').length || 3}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setServiceTypeFilter('all')}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer select-none ${
                          serviceTypeFilter === 'all'
                            ? 'bg-purple-600 text-white'
                            : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        All ({servicesList.length || 11})
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5 transition-all">
                      {servicesList.length > 0 ? (
                        servicesList
                          .filter(svc => 
                            serviceTypeFilter === 'all' 
                              ? true 
                              : serviceTypeFilter === 'monthly' 
                                ? svc.category === 'monthly' 
                                : svc.category !== 'monthly'
                          )
                          .map((svc) => {
                            const isChecked = selectedServices.includes(svc.name);
                            const price = getEffectivePrice(svc);
                            return (
                              <button
                                type="button" aria-pressed={isChecked} key={svc.id}
                                onClick={() => handleServiceToggle(svc.name)}
                                className={`px-3.5 py-2.5 rounded-xl border cursor-pointer transition-colors text-left flex items-center justify-between select-none ${
                                  isChecked
                                    ? 'border-purple-500 bg-purple-600/20 shadow-[0_0_20px_rgba(147,51,234,0.25)] ring-1 ring-purple-500/40'
                                    : isLight
                                      ? 'border-slate-200 bg-slate-50 hover:border-purple-300 hover:bg-slate-100/70'
                                      : 'border-white/10 bg-slate-800/80 dark:bg-white/[0.05] hover:bg-white/[0.09] hover:border-purple-500/40'
                                }`}
                              >
                                <span className="flex items-center gap-3">
                                  <span className={`w-4 h-4 rounded border flex items-center justify-center ${
                                    isChecked ? 'border-purple-500 bg-purple-600 text-white' : isLight ? 'border-slate-300 bg-white' : 'border-white/30 bg-black/60'
                                  }`}>
                                    {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                                  </span>
                                  <span>
                                    <span className={`text-xs sm:text-sm font-extrabold block ${isLight ? 'text-slate-900' : 'text-white'}`}>{svc.name}</span>
                                    {price > 0 && (
                                      <span className="text-[11px] text-purple-600 dark:text-purple-300 font-black">
                                        ₹{price.toLocaleString('en-IN')} {svc.price_suffix ? `(${svc.price_suffix})` : ''}
                                      </span>
                                    )}
                                  </span>
                                </span>
                                <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border ${
                                  isLight 
                                    ? svc.category === 'monthly' ? 'bg-purple-100 border-purple-200 text-purple-800' : 'bg-slate-200 border-slate-300 text-slate-700'
                                    : svc.category === 'monthly' ? 'bg-pink-500/20 border-pink-500/30 text-pink-300' : 'bg-purple-500/20 border-purple-500/30 text-purple-200'
                                }`}>
                                  {svc.category === 'monthly' ? 'Monthly' : 'One-time'}
                                </span>
                              </button>
                            );
                          })
                      ) : (
                        ['Social Media Post', 'Carousel Graphic', 'Logo Design', 'Business Flyer', 'Custom Landing Page', 'Growth Plan Retainer'].map((name) => (
                          <button
                            type="button" aria-pressed={selectedServices.includes(name)} key={name}
                            onClick={() => handleServiceToggle(name)}
                            className={`px-3.5 py-2.5 rounded-xl border cursor-pointer transition-colors text-left flex items-center gap-3 select-none ${
                              selectedServices.includes(name)
                                ? 'border-purple-500 bg-purple-600/20 shadow-[0_0_20px_rgba(147,51,234,0.25)] ring-1 ring-purple-500/40'
                                : isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-slate-800/80 dark:bg-white/[0.05] hover:bg-white/[0.09] hover:border-purple-500/40'
                            }`}
                          >
                            <span className={`w-4 h-4 rounded border flex items-center justify-center ${
                              selectedServices.includes(name) ? 'border-purple-500 bg-purple-600 text-white' : 'border-white/30 bg-black/60'
                            }`}>
                              {selectedServices.includes(name) && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                            <span className={`text-xs sm:text-sm font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>{name}</span>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}

                {/* STEP 3: Client Details & Estimated Budget Summary */}
                {step === 3 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div>
                      <h4 className={`text-lg font-black mb-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        Step 3: Enter your details to get your proposal
                      </h4>
                      <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
                        We will bundle your selections into a tailored execution pricing sheet and client account.
                      </p>
                    </div>

                    {/* Selection & Estimated Budget Summary */}
                    <div className={`p-4 rounded-2xl border text-xs space-y-2.5 ${
                      isLight ? 'bg-purple-50/80 border-purple-200 text-slate-800' : 'border-purple-500/30 bg-slate-800/80 dark:bg-white/[0.05] text-gray-200'
                    }`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-500/20 pb-2">
                        <div>
                          <span className="font-extrabold text-purple-600 dark:text-purple-400">Chosen Goal: </span>
                          <span className="font-semibold text-slate-800 dark:text-white">{currentGoalDesc?.title}</span>
                        </div>
                        {calculatedEstimatedBudget > 0 && (
                          <div className="font-black text-purple-700 dark:text-cyan-300">
                            Est. Base Investment: ₹{calculatedEstimatedBudget.toLocaleString('en-IN')}
                          </div>
                        )}
                      </div>
                      <div>
                        <span className="font-extrabold text-purple-600 dark:text-purple-400">Selected Scope: </span>
                        <span className="text-slate-700 dark:text-gray-300 font-medium">{selectedServices.length > 0 ? selectedServices.join(', ') : 'Custom strategic growth scope'}</span>
                      </div>
                    </div>

                    <form onSubmit={handleSubmit} id="wizard-lead-form" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="contact-name" className={`block text-[10px] font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-gray-300'}`}>Name *</label>
                        <input
                          required id="contact-name" name="name" value={form.name} onChange={handleChange}
                          placeholder="Alex Johnson"
                          className={`w-full rounded-xl px-4 py-2.5 text-xs outline-none transition-all border ${
                            isLight
                              ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-purple-600 focus:bg-white'
                              : 'bg-slate-800/90 dark:bg-black/60 border-white/15 hover:border-white/30 focus:border-purple-500 text-white placeholder-gray-400'
                          }`}
                        />
                      </div>
                      <div>
                        <label htmlFor="contact-email" className={`block text-[10px] font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-gray-300'}`}>Email *</label>
                        <input
                          required id="contact-email" name="email" value={form.email} onChange={handleChange} type="email"
                          placeholder="alex@company.com"
                          className={`w-full rounded-xl px-4 py-2.5 text-xs outline-none transition-all border ${
                            isLight
                              ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-purple-600 focus:bg-white'
                              : 'bg-slate-800/90 dark:bg-black/60 border-white/15 hover:border-white/30 focus:border-purple-500 text-white placeholder-gray-400'
                          }`}
                        />
                      </div>
                      <div>
                        <label htmlFor="contact-company" className={`block text-[10px] font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-gray-300'}`}>Company</label>
                        <input
                          id="contact-company" name="company" value={form.company} onChange={handleChange}
                          placeholder="Acme Corp"
                          className={`w-full rounded-xl px-4 py-2.5 text-xs outline-none transition-all border ${
                            isLight
                              ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-purple-600 focus:bg-white'
                              : 'bg-slate-800/90 dark:bg-black/60 border-white/15 hover:border-white/30 focus:border-purple-500 text-white placeholder-gray-400'
                          }`}
                        />
                      </div>
                      <div>
                        <label htmlFor="contact-region" className={`block text-[10px] font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-gray-300'}`}>Region / Country *</label>
                        <select
                          required id="contact-region" name="region" value={form.region} onChange={handleChange}
                          className={`w-full rounded-xl px-4 py-2.5 text-xs outline-none transition-all cursor-pointer font-medium border ${
                            isLight
                              ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-purple-600 focus:bg-white'
                              : 'bg-slate-800/90 dark:bg-black/60 border-white/15 hover:border-white/30 focus:border-purple-500 text-white'
                          }`}
                        >
                          {REGIONS.map(r => (
                            <option key={r} value={r} className={isLight ? 'bg-white text-slate-900' : 'bg-gray-900 text-white'}>{r}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="contact-budget" className={`block text-[10px] font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-gray-300'}`}>Monthly Budget Range</label>
                        <select
                          id="contact-budget" name="budget" value={form.budget} onChange={handleChange}
                          className={`w-full rounded-xl px-4 py-2.5 text-xs outline-none transition-all cursor-pointer font-medium border ${
                            isLight
                              ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-purple-600 focus:bg-white'
                              : 'bg-slate-800/90 dark:bg-black/60 border-white/15 hover:border-white/30 focus:border-purple-500 text-white'
                          }`}
                        >
                          <option value="" className={isLight ? 'bg-white' : 'bg-gray-900'}>
                            {calculatedEstimatedBudget > 0 ? `Calculated (~₹${calculatedEstimatedBudget.toLocaleString('en-IN')})` : 'Select range…'}
                          </option>
                          {activeBudgets.map(b => <option key={b} value={b} className={isLight ? 'bg-white text-slate-900' : 'bg-gray-900 text-white'}>{b}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="contact-timeline" className={`block text-[10px] font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-gray-300'}`}>Target Launch Timeline</label>
                        <select
                          id="contact-timeline" name="timeline" value={form.timeline} onChange={handleChange}
                          className={`w-full rounded-xl px-4 py-2.5 text-xs outline-none transition-all cursor-pointer font-medium border ${
                            isLight
                              ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-purple-600 focus:bg-white'
                              : 'bg-slate-800/90 dark:bg-black/60 border-white/15 hover:border-white/30 focus:border-purple-500 text-white'
                          }`}
                        >
                          {TIMELINES.map(t => (
                            <option key={t} value={t} className={isLight ? 'bg-white text-slate-900' : 'bg-gray-900 text-white'}>{t}</option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label htmlFor="contact-message" className={`block text-[10px] font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-gray-300'}`}>Additional Requirements (Optional)</label>
                        <textarea
                          id="contact-message" name="message" value={form.message} onChange={handleChange} rows={3}
                          placeholder="Add any specific context, design preferences, or campaign timeline instructions..."
                          className={`w-full rounded-xl px-4 py-2.5 text-xs outline-none transition-all resize-none border ${
                            isLight
                              ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-purple-600 focus:bg-white'
                              : 'bg-slate-800/90 dark:bg-black/60 border-white/15 hover:border-white/30 focus:border-purple-500 text-white placeholder-gray-400'
                          }`}
                        />
                      </div>

                      {/* Client Account Notice */}
                      <div className={`md:col-span-2 p-4 rounded-2xl border flex items-start gap-3 text-xs ${
                        isLight ? 'bg-purple-50 border-purple-200 text-slate-700' : 'bg-purple-950/20 border-purple-500/20 text-gray-300'
                      }`}>
                        <ShieldCheck className="w-5 h-5 text-purple-500 shrink-0 mt-0.5" />
                        <div>
                          <div className={`font-bold mb-0.5 ${isLight ? 'text-purple-900' : 'text-white'}`}>Client Portal Access &amp; Auto-Provisioning</div>
                          <p className="text-[11px] leading-relaxed">
                            Upon proposal approval by our admin team, your official <strong>Client ID &amp; Username</strong> and <strong>Temporary Password</strong> will be automatically dispatched to your email for direct access to your project dashboard.
                          </p>
                        </div>
                      </div>

                      <div className="md:col-span-2 min-w-0">
                        {step === 3 && status !== 'loading' && <InquiryVerification onTokenChange={setCaptchaToken} />}
                      </div>
                    </form>
                  </motion.div>
                )}

                {error && (
                  <div className="flex items-center gap-2 text-red-400 text-xs mt-2 font-medium">
                    <AlertCircle className="w-4 h-4" aria-hidden="true" /> <span role="alert">{error}</span>
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className={`flex items-center justify-between pt-6 border-t ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={prevStep}
                      disabled={status === 'loading'}
                      className="flex items-center gap-2 px-5 py-3 rounded-xl glass-btn text-xs font-bold transition-all cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" /> Back
                    </button>
                  ) : (
                    <div />
                  )}

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={nextStep}
                      className="flex items-center gap-2 px-6 py-3 rounded-[10px] bg-[#14B8A6] hover:bg-[#0d9488] text-xs font-semibold text-[#0A2A2F] shadow-[0_4px_16px_rgba(20,184,166,0.3)] transition-all cursor-pointer"
                    >
                      Next Step <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <motion.button
                      type="submit"
                      form="wizard-lead-form"
                      disabled={status === 'loading' || !captchaToken}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className="flex items-center gap-2.5 px-8 py-3.5 rounded-[10px] bg-[#14B8A6] hover:bg-[#0d9488] text-xs font-semibold text-[#0A2A2F] disabled:opacity-60 shadow-[0_4px_20px_rgba(20,184,166,0.35)] transition-all cursor-pointer"
                    >
                      {status === 'loading' ? (
                        <div className="w-4 h-4 border-2 border-[#0A2A2F]/30 border-t-[#0A2A2F] rounded-full animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4" /> Generate My Customized Proposal
                        </>
                      )}
                    </motion.button>
                  )}
                </div>
              </div>
            )}
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}
