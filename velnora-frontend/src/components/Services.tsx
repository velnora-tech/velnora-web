'use client';
import { useState, useEffect, useRef, type MouseEvent } from 'react';
import {
  Search,
  PenTool,
  BarChart2,
  Code,
  Film,
  Megaphone,
  HelpCircle,
  Layers,
  Check,
  Send,
  X,
  Sparkles,
  Target,
} from 'lucide-react';
import AnimatedSection from '@/components/ui/AnimatedSection';
import InquiryVerification from '@/components/InquiryVerification';
import ServicePrice from '@/components/ServicePrice';
import { pricingApi, contactApi, formatServicePrice, getEffectivePrice, type PricingItem, type DepartmentItem, type DepartmentPillar, departmentPillars, departmentApi } from '@/lib/api';

const departmentIcons = {
  branding: PenTool,
  web: Code,
  content: Layers,
  social: Film,
  performance: Target,
  seo: Search,
  email: Megaphone,
  growth: BarChart2,
  other: Layers,
};
const ICON_MAP: Record<string, any> = {
  'social media post': Film,
  'carousel': Layers,
  'logo design': PenTool,
  'business card/flyer': Megaphone,
  'starter': Code,
  'growth': BarChart2,
  'premium': Search,
};

function getIcon(name: string) {
  const normalized = name.toLowerCase();
  for (const key in ICON_MAP) {
    if (normalized.includes(key)) {
      return ICON_MAP[key];
    }
  }
  return HelpCircle;
}

export default function Services() {
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [departmentStatus, setDepartmentStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [departmentAttempt, setDepartmentAttempt] = useState(0);
  const [services, setServices] = useState<PricingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pricingUnavailable, setPricingUnavailable] = useState(false);
  const [pricingAttempt, setPricingAttempt] = useState(0);
  const [activeTab, setActiveTab] = useState<'departments' | 'single' | 'monthly'>('departments');
  const [departmentPillar, setDepartmentPillar] = useState<DepartmentPillar | null>(null);
  const [selectedService, setSelectedService] = useState<PricingItem | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<DepartmentItem | null>(null);
  const [subFilter, setSubFilter] = useState<string>('all');
  const [isLight, setIsLight] = useState(false);

  // Theme detector hook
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

  // Inquiry form states
  const [form, setForm] = useState({ name: '', email: '', company: '', message: '' });
  const [inquiryStatus, setInquiryStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [inquiryError, setInquiryError] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const inquirySession = useRef(0);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    departmentApi.list(controller.signal).then((items) => {
      if (controller.signal.aborted) return;
      setDepartments(items);
      setDepartmentStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setDepartmentStatus('error');
    });
    return () => controller.abort();
  }, [departmentAttempt]);

  useEffect(() => {
    const selectFromHash = () => {
      const hash = window.location.hash;
      const pillar = departmentPillars.find((name) => hash === `#services-${name.toLowerCase()}`);
      if (hash !== '#services' && !pillar) return;
      setActiveTab('departments');
      setDepartmentPillar(pillar ?? null);
      setSearchQuery('');
    };

    selectFromHash();
    window.addEventListener('hashchange', selectFromHash);
    return () => window.removeEventListener('hashchange', selectFromHash);
  }, []);

  const selectTab = (tab: typeof activeTab) => {
    if (tab === activeTab) return;
    if (departmentPillar) {
      setDepartmentPillar(null);
      if (window.location.hash === `#services-${departmentPillar.toLowerCase()}`) {
        window.history.replaceState(window.history.state, '', '#services');
      }
    }
    setActiveTab(tab);
    setSearchQuery('');
  };

  const selectPillar = (event: MouseEvent<HTMLAnchorElement>, pillar: DepartmentPillar | null) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (pillar === departmentPillar) return;
    window.history.pushState(window.history.state, '', event.currentTarget.hash);
    setDepartmentPillar(pillar);
    setSearchQuery('');
  };

  useEffect(() => {
    if (activeTab === 'departments') return;

    const controller = new AbortController();
    setLoading(true);
    setPricingUnavailable(false);
    pricingApi.list(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setServices(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPricingUnavailable(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [activeTab, pricingAttempt]);

  const dialog = useRef<HTMLDialogElement>(null);
  const isModalOpen = Boolean(selectedService || selectedDepartment);

  useEffect(() => {
    const panel = dialog.current;
    if (!isModalOpen || !panel) return;
    const trigger = document.activeElement;
    panel.showModal();
    document.documentElement.classList.add('overflow-hidden');
    document.body.classList.add('overflow-hidden');
    return () => {
      panel.close();
      document.documentElement.classList.remove('overflow-hidden');
      document.body.classList.remove('overflow-hidden');
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, [isModalOpen]);

  const openDepartmentModal = (dept: DepartmentItem) => {
    setSelectedDepartment(dept);
    setSelectedService(null);
    setForm({
      name: '',
      email: '',
      company: '',
      message: `Hi! We are looking for support from your ${dept.name} department (${dept.pillar} pillar). Please share your approach, timeline, and recommended scope for our business.`,
    });
    setInquiryStatus('idle');
    setInquiryError('');
  };

  const openInquiryModal = (svc: PricingItem) => {
    setSelectedService(svc);
    setSelectedDepartment(null);
    setForm({
      name: '',
      email: '',
      company: '',
      message: `Hi! I am interested in your ${svc.name} ${svc.category === 'monthly' ? 'Monthly Plan' : 'Service'}. Please share the detailed scope and timeline.`,
    });
    setInquiryStatus('idle');
    setInquiryError('');
  };

  const closeModal = () => {
    inquirySession.current += 1;
    setCaptchaToken('');
    setSelectedService(null);
    setSelectedDepartment(null);
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!selectedService && !selectedDepartment) || !captchaToken || inquiryStatus === 'submitting') return;
    const session = inquirySession.current;
    setInquiryStatus('submitting');
    setCaptchaToken('');
    setInquiryError('');

    try {
      const budgetLabel = selectedService
        ? `${formatServicePrice(getEffectivePrice(selectedService))} ${selectedService.price_suffix === 'onwards' ? 'onwards' : `/ ${selectedService.price_suffix}`}`
        : 'Consultation & Custom SOW';

      const requestedLabel = selectedService
        ? `${selectedService.name} (${selectedService.category})`
        : `${selectedDepartment?.name} (${selectedDepartment?.pillar})`;

      await contactApi.submit({
        name: form.name,
        email: form.email,
        company: form.company,
        budget: budgetLabel,
        message: `${form.message}\n\n[Department / Service Requested: ${requestedLabel}]`,
        turnstile_token: captchaToken,
      });
      if (session === inquirySession.current) setInquiryStatus('success');
    } catch {
      if (session !== inquirySession.current) return;
      setInquiryError('We could not send your inquiry. Please try again or email hello@velnora.studio.');
      setInquiryStatus('error');
    }
  };

  const filteredPricing = services.filter((s) => s.category === activeTab);

  const displayedPricing = filteredPricing.filter(s => {
    if (subFilter === 'all') return true;
    if (subFilter === 'branding') return s.service_type === 'branding';
    if (subFilter === 'social') return s.service_type === 'social';
    if (subFilter === 'development') return s.service_type === 'development' || s.service_type === 'marketing';
    if (subFilter === 'other') return s.service_type === 'other' || !s.service_type;
    return true;
  }).filter(s => {
    if (!searchQuery) return true;
    return s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           (s.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
           (s.features || []).some(f => f.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  const displayedDepartments = departments.filter(d => {
    if (departmentPillar && d.pillar !== departmentPillar) return false;
    if (!searchQuery) return true;
    return d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           d.scope.toLowerCase().includes(searchQuery.toLowerCase()) ||
           d.deliverables.some(item => item.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  return (
    <section id="services" className="agency-services relative" aria-labelledby="services-title">
      {departmentPillars.map((pillar) => (
        <div key={pillar} id={`services-${pillar.toLowerCase()}`} className="agency-anchor" />
      ))}
      <div className="agency-container">
        <div className="agency-split agency-section-intro" data-entrance="heading">
          <div>
            <p className="agency-label">Services</p>
            <h2 id="services-title" className="agency-heading">Find the right service for your goal.</h2>
          </div>
          <p>Explore Create, Market, and Grow by department. For a defined scope, compare one-time creative sprints or monthly retainers and see what each includes.</p>
        </div>

        <div className="agency-service-toolbar" data-entrance="rule">
          <div className="agency-service-switch" role="group" aria-label="Service type">
            <button type="button" aria-pressed={activeTab === 'departments'} onClick={() => selectTab('departments')}><Layers aria-hidden="true" /> Core departments</button>
            <button type="button" aria-pressed={activeTab === 'single'} onClick={() => selectTab('single')}><Sparkles aria-hidden="true" /> Creative sprints</button>
            <button type="button" aria-pressed={activeTab === 'monthly'} onClick={() => selectTab('monthly')}><BarChart2 aria-hidden="true" /> Growth retainers</button>
          </div>

          <div className="agency-service-searchbox">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label={activeTab === 'departments' ? 'Search departments or deliverables' : 'Search packages'}
              placeholder={activeTab === 'departments' ? 'Search departments or deliverables' : 'Search packages'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="agency-service-search"
            />
          </div>

          {activeTab === 'departments' && (
            <div className="agency-department-filters" role="group" aria-label="Filter core departments">
              <a href="#services" onClick={(event) => selectPillar(event, null)} aria-current={departmentPillar === null ? 'true' : undefined}>All departments</a>
              {departmentPillars.map((pillar) => (
                <a key={pillar} href={`#services-${pillar.toLowerCase()}`} onClick={(event) => selectPillar(event, pillar)} aria-current={departmentPillar === pillar ? 'true' : undefined}>
                  {pillar[0] + pillar.slice(1).toLowerCase()}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* ─── TAB 1: 8 CORE AGENCY DEPARTMENTS (BRIEF ALIGNED) ─── */}
        {activeTab === 'departments' && (
          <div className="space-y-12">
            {departmentStatus === 'loading' && <p className="agency-work-status" role="status">Loading departments…</p>}
            {departmentStatus === 'error' && (
              <div className="agency-work-status" role="status">
                <span>Departments are temporarily unavailable.</span>
                <button type="button" className="agency-text-link" onClick={() => {
                  setDepartmentStatus('loading');
                  setDepartmentAttempt((attempt) => attempt + 1);
                }}>Try again</button>
              </div>
            )}
            {departmentStatus === 'ready' && !displayedDepartments.length && (
              <p className="agency-work-status" role="status">{departments.length ? 'No departments match these filters.' : 'No departments are published yet.'}</p>
            )}
            <div className="agency-service-grid">
              {displayedDepartments.map((dept) => {
                const Icon = departmentIcons[dept.icon] ?? Layers;
                return (
                  <article key={dept.id} className="agency-pillar agency-service-card" data-entrance="rise">
                    <div className="agency-pillar-category">
                      <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
                      <span>{dept.pillar[0] + dept.pillar.slice(1).toLowerCase()}</span>
                    </div>
                    <h3>{dept.name}</h3>
                    <p>{dept.scope}</p>
                    <span className="agency-service-fulfillment">{dept.fulfillment}</span>
                    <div className="agency-service-deliverables">
                      <h4>What you get</h4>
                      <ul>
                        {dept.deliverables.map((item) => (
                          <li key={item}><Check size={16} aria-hidden="true" />{item}</li>
                        ))}
                      </ul>
                    </div>
                    <button type="button" className="agency-text-link" onClick={() => openDepartmentModal(dept)} aria-label={`Enquire about ${dept.name}`}>
                      Discuss this service
                    </button>
                  </article>
                );
              })}
            </div>

            {/* Service Availability Disclosure Banner from Brief */}
            <AnimatedSection>
              <div className="agency-service-support">
                <div>
                  <h3>How we deliver</h3>
                  <p>Our studio handles brand strategy, UX/UI, and web architecture. We bring in specialist partners when the work calls for it.</p>
                </div>
                <a href="#contact" className="agency-text-link">Discuss a custom engagement</a>
              </div>
            </AnimatedSection>
          </div>
        )}

        {/* ─── TAB 2 & 3: DYNAMIC PRICING ITEMS (SPRINTS & RETAINERS) ─── */}
        {activeTab !== 'departments' && (
          <div>
            {loading ? (
              <div className="flex items-center justify-center py-20" role="status">
                <span className="sr-only">Loading service packages</span>
                <div className="w-10 h-10 border-4 border-[#14B8A6]/30 border-t-[#14B8A6] rounded-full animate-spin motion-reduce:animate-none" aria-hidden="true" />
              </div>
            ) : pricingUnavailable ? (
              <div className="agency-work-status" role="status">
                <p>Service packages are temporarily unavailable.</p>
                <button type="button" className="agency-text-link" onClick={() => setPricingAttempt((attempt) => attempt + 1)}>Retry loading prices</button>
              </div>
            ) : displayedPricing.length === 0 ? (
              <div className="text-center py-20 border border-[#DCEDE9] dark:border-[#285653] rounded-2xl bg-white/[0.01]">
                <p className="text-slate-500 dark:text-gray-400">{filteredPricing.length === 0 ? 'No packages are listed in this category yet.' : 'No packages found matching this filter.'}</p>
              </div>
            ) : (
              <div className="agency-service-grid">
                {displayedPricing.map((svc) => {
                  const Icon = getIcon(svc.name);
                  return (
                    <article key={svc.id} className="agency-pillar agency-service-card" data-entrance="rise">
                      <div className="agency-pillar-category">
                        <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
                        <span>{svc.category === 'monthly' ? 'Monthly retainer' : 'Creative sprint'}</span>
                      </div>
                      <h3>{svc.name}</h3>
                      <div className="agency-service-price"><ServicePrice item={svc} /></div>
                      {svc.description && <p>{svc.description}</p>}
                      {svc.features?.length > 0 && (
                        <div className="agency-service-deliverables">
                          <h4>What you get</h4>
                          <ul>
                            {svc.features.map((feature) => (
                              <li key={feature}><Check size={16} aria-hidden="true" />{feature}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <button type="button" className="agency-text-link" onClick={() => openInquiryModal(svc)} aria-label={`View scope and book ${svc.name}`}>
                        View scope and book
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── INQUIRY MODAL (DEPARTMENTS & PACKAGES COMPLIANT) ─── */}
        {isModalOpen && (
            <dialog
              ref={dialog}
              aria-labelledby="service-inquiry-title"
              onCancel={closeModal}
              data-lenis-prevent
              onWheel={(event) => event.stopPropagation()}
              onTouchMove={(event) => event.stopPropagation()}
              className={`agency-service-dialog custom-scrollbar overflow-y-auto overscroll-contain fixed inset-0 m-auto max-h-[85dvh] rounded-2xl border p-5 sm:p-8 ${
                isLight
                  ? 'bg-white border-[#DCEDE9] text-[#0A2A2F] shadow-[0_25px_80px_rgba(10,42,47,0.12)]'
                  : 'bg-[#0A2A2F]/98 border-[#285653] text-[#F7F9F8] shadow-[0_0_80px_rgba(0,0,0,0.8)] backdrop-blur-3xl'
              }`}
            >
              {/* Close Button */}
              <button
                type="button"
                aria-label="Close service inquiry"
                onClick={closeModal}
                className={`absolute top-6 right-6 p-2 rounded-xl border transition-colors outline-none cursor-pointer ${
                  isLight
                    ? 'bg-slate-100 border-[#DCEDE9] hover:bg-slate-200 text-[#0A2A2F]'
                    : 'bg-[#0F4F4B]/50 border-[#285653] hover:bg-[#0F4F4B] text-[#F7F9F8]'
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              {/* Header Badge */}
              <div className="mb-4 flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-[#14B8A6]" />
                <span className="text-xs uppercase font-bold tracking-[0.2em] text-[#14B8A6]">
                  {selectedDepartment ? `Agency Scope • ${selectedDepartment.pillar}` : 'Custom SOW & Inquiry'}
                </span>
              </div>

              {/* Title */}
              <h3 id="service-inquiry-title" className={`pr-10 text-2xl sm:text-3xl font-bold mb-2 font-display ${isLight ? 'text-[#0A2A2F]' : 'text-[#F7F9F8]'}`}>
                {selectedDepartment ? selectedDepartment.name : selectedService?.name}
              </h3>

              {/* Subtitle / Scope Preview */}
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#DCEDE9] mb-6 leading-relaxed">
                {selectedDepartment ? selectedDepartment.scope : selectedService?.description}
              </p>

              {selectedService && <div className="mb-6"><ServicePrice item={selectedService} /></div>}

              {/* Deliverables / Features Block */}
              <div className="mb-8">
                <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isLight ? 'text-slate-600' : 'text-[#8AA9A1]'}`}>
                  {selectedDepartment ? 'Official Deliverables:' : 'Included Package Features:'}
                </h4>
                <div className={`grid sm:grid-cols-2 gap-2.5 p-4 rounded-xl border ${
                  isLight ? 'bg-slate-50 border-[#DCEDE9] text-[#0A2A2F]' : 'bg-[#0F4F4B]/20 border-[#285653] text-[#DCEDE9]'
                }`}>
                  {(selectedDepartment ? selectedDepartment.deliverables : selectedService?.features || []).map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs font-medium">
                      <Check className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Client Interest Form */}
              <div className={`border-t pt-6 ${isLight ? 'border-[#DCEDE9]' : 'border-[#285653]'}`}>
                <h4 className={`text-base font-black mb-4 ${isLight ? 'text-[#0A2A2F]' : 'text-[#F7F9F8]'}`}>
                  Request Proposal &amp; Consultation
                </h4>

                {inquiryStatus === 'success' ? (
                  <div className="p-6 rounded-2xl bg-[#0F4F4B]/30 border border-[#14B8A6]/40 text-center">
                    <Check className="w-10 h-10 text-[#14B8A6] mx-auto mb-2" />
                    <h5 className={`text-lg font-bold mb-1 ${isLight ? 'text-[#0A2A2F]' : 'text-[#F7F9F8]'}`}>Enquiry Received!</h5>
                    <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-[#DCEDE9]'}`}>
                      Our strategic director will review your requirements and follow up within 24 business hours.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleInquirySubmit} className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="service-inquiry-name" className={`block text-xs font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-[#DCEDE9]'}`}>
                          Your Name
                        </label>
                        <input
                          required
                          id="service-inquiry-name" value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="John Doe"
                          className={`w-full rounded-[10px] px-3.5 py-2.5 text-xs outline-none transition-colors border ${
                            isLight
                              ? 'bg-slate-50 border-[#DCEDE9] text-[#0A2A2F] placeholder-slate-400 focus:border-[#14B8A6]'
                              : 'bg-[#0F4F4B]/30 border-[#285653] text-[#F7F9F8] placeholder-gray-400 focus:border-[#14B8A6]'
                          }`}
                        />
                      </div>
                      <div>
                        <label htmlFor="service-inquiry-email" className={`block text-xs font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-[#DCEDE9]'}`}>
                          Work Email
                        </label>
                        <input
                          required
                          type="email"
                          id="service-inquiry-email" value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="john@company.com"
                          className={`w-full rounded-[10px] px-3.5 py-2.5 text-xs outline-none transition-colors border ${
                            isLight
                              ? 'bg-slate-50 border-[#DCEDE9] text-[#0A2A2F] placeholder-slate-400 focus:border-[#14B8A6]'
                              : 'bg-[#0F4F4B]/30 border-[#285653] text-[#F7F9F8] placeholder-gray-400 focus:border-[#14B8A6]'
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="service-inquiry-company" className={`block text-xs font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-[#DCEDE9]'}`}>
                        Company / Brand Name
                      </label>
                      <input
                        id="service-inquiry-company" value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                        placeholder="Company Inc."
                        className={`w-full rounded-[10px] px-3.5 py-2.5 text-xs outline-none transition-colors border ${
                          isLight
                            ? 'bg-slate-50 border-[#DCEDE9] text-[#0A2A2F] placeholder-slate-400 focus:border-[#14B8A6]'
                            : 'bg-[#0F4F4B]/30 border-[#285653] text-[#F7F9F8] placeholder-gray-400 focus:border-[#14B8A6]'
                        }`}
                      />
                    </div>

                    <div>
                      <label htmlFor="service-inquiry-message" className={`block text-xs font-bold uppercase mb-1.5 ${isLight ? 'text-slate-700' : 'text-[#DCEDE9]'}`}>
                        Project Objective &amp; Requirements
                      </label>
                      <textarea
                        required
                        rows={3}
                        id="service-inquiry-message" value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        className={`w-full rounded-[10px] px-3.5 py-2.5 text-xs outline-none transition-colors border resize-none ${
                          isLight
                            ? 'bg-slate-50 border-[#DCEDE9] text-[#0A2A2F] placeholder-slate-400 focus:border-[#14B8A6]'
                            : 'bg-[#0F4F4B]/30 border-[#285653] text-[#F7F9F8] placeholder-gray-400 focus:border-[#14B8A6]'
                        }`}
                      />
                    </div>

                    {inquiryStatus !== 'submitting' && <InquiryVerification onTokenChange={setCaptchaToken} />}

                    {inquiryError && (
                      <p role="alert" className="text-sm text-rose-500 font-medium">{inquiryError}</p>
                    )}

                    <button
                      type="submit"
                      disabled={inquiryStatus === 'submitting' || !captchaToken}
                      className="w-full py-3 rounded-[10px] bg-[#14B8A6] hover:bg-[#0F4F4B] text-[#0A2A2F] hover:text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {inquiryStatus === 'submitting' ? (
                        <div className="w-4 h-4 border-2 border-[#0A2A2F] border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>Submit Proposal Request</span>
                          <Send className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </dialog>
        )}
      </div>
    </section>
  );
}
