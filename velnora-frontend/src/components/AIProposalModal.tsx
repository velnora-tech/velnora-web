'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  FileText,
  X,
  Copy,
  Check,
  Printer,
  Mail,
  Send,
  Loader2,
  Calendar,
  Building2,
  User,
  ShieldCheck,
  Zap,
  CheckCircle2,
  CreditCard,
  Layers,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  Edit3,
} from 'lucide-react';
import { proposalApi, type ProposalResponse, type ProposalPayload, type Lead } from '@/lib/api';

interface AIProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialLead?: Lead | null;
  token?: string;
  onMarkProposalSent?: (leadId: number) => void;
}

export default function AIProposalModal({
  isOpen,
  onClose,
  initialLead,
  token,
  onMarkProposalSent,
}: AIProposalModalProps) {
  const [mounted, setMounted] = useState(false);
  const [isLight, setIsLight] = useState(false);
  const [activeViewTab, setActiveViewTab] = useState<'preview' | 'email' | 'markdown'>('preview');

  // Input states
  const [leadName, setLeadName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [budget, setBudget] = useState('');
  const [timeline, setTimeline] = useState('');
  const [services, setServices] = useState<string[]>([]);
  const [clientRequirements, setClientRequirements] = useState('');
  const [customScopeNotes, setCustomScopeNotes] = useState('');

  // Generation states
  const [generating, setGenerating] = useState(false);
  const [proposal, setProposal] = useState<ProposalResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'markdown' | 'email' | 'link' | null>(null);
  const [updatingCrm, setUpdatingCrm] = useState(false);

  useEffect(() => {
    setMounted(true);

    const checkTheme = () => {
      const isL =
        document.body.classList.contains('light-theme') ||
        document.documentElement.classList.contains('light-theme');
      setIsLight(isL);
    };
    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  // Populate from lead
  useEffect(() => {
    if (initialLead) {
      setLeadName(initialLead.name || '');
      setCompany(initialLead.company || '');
      setEmail(initialLead.email || '');
      setBudget(initialLead.budget || '$3,000 - $7,500');
      setTimeline(initialLead.timeline || '2-4 Weeks');
      setClientRequirements(initialLead.message || '');
      setCustomScopeNotes('');

      // Parse services from message
      const svcs: string[] = [];
      if (initialLead.message) {
        for (const line of initialLead.message.split('\n')) {
          if (line.trim().startsWith('Services of Interest:')) {
            const rest = line.replace('Services of Interest:', '').trim();
            if (rest && rest !== 'None selected') {
              rest.split(',').forEach(s => {
                const trimmed = s.trim();
                if (trimmed && trimmed.toLowerCase() !== 'premium') svcs.push(trimmed);
              });
            }
          }
        }
      }
      setServices(svcs.length > 0 ? svcs : ['Web Design & React Dev', 'Technical SEO', 'Paid Ads']);
    } else {
      setLeadName('');
      setCompany('');
      setEmail('');
      setBudget('$5,000');
      setTimeline('2-3 Weeks');
      setServices(['Web Design & React Dev', 'Technical SEO']);
      setClientRequirements('');
      setCustomScopeNotes('');
    }
  }, [initialLead, isOpen]);

  if (!mounted || !isOpen) return null;

  const handleGenerateProposal = async () => {
    setGenerating(true);
    setError(null);
    try {
      const payload: ProposalPayload = {
        leadName: leadName.trim() || 'Prospective Client',
        company: company.trim() || 'Client Brand',
        email: email.trim(),
        budget: budget.trim() || '$3,000 - $7,500',
        timeline: timeline.trim() || '2-4 Weeks',
        services: services.length > 0 ? services : ['Digital Growth & Web Engineering'],
        clientRequirements: clientRequirements.trim(),
        customScopeNotes: customScopeNotes.trim(),
      };

      const res = await proposalApi.generate(payload);
      setProposal(res);
      setActiveViewTab('preview');
    } catch (err: any) {
      setError(err?.message || 'Failed to generate proposal');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = (text: string, type: 'markdown' | 'email' | 'link') => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleMarkSent = async () => {
    if (!initialLead || !onMarkProposalSent) return;
    setUpdatingCrm(true);
    try {
      await onMarkProposalSent(initialLead.id);
    } finally {
      setUpdatingCrm(false);
    }
  };

  const handleOpenEmailClient = () => {
    if (!proposal) return;
    const recipient = email || '';
    const subject = encodeURIComponent(proposal.emailDraft.subject);
    const body = encodeURIComponent(proposal.emailDraft.body);
    window.open(`mailto:${recipient}?subject=${subject}&body=${body}`, '_blank');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] overflow-y-auto flex items-center justify-center p-3 sm:p-6"
      style={{
        backgroundColor: isLight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(5, 0, 15, 0.85)',
        backdropFilter: 'blur(16px)',
      }}
      onWheel={e => e.stopPropagation()}
      onTouchMove={e => e.stopPropagation()}
    >
      {/* Background click to close */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Card */}
      <div
        className={`relative z-10 w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl border overflow-hidden transition-colors ${
          isLight
            ? 'bg-white text-slate-900 border-purple-200 shadow-[0_25px_70px_rgba(124,58,237,0.2)]'
            : 'bg-[#0d0622] text-white border-purple-500/30 shadow-[0_25px_80px_rgba(0,0,0,0.85)]'
        }`}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`shrink-0 p-5 sm:px-8 sm:py-6 border-b flex items-center justify-between transition-colors ${
            isLight
              ? 'bg-purple-50/70 border-purple-100 text-slate-900'
              : 'bg-white/[0.02] border-white/10 text-white'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 border border-purple-400/40 flex items-center justify-center shadow-lg shadow-purple-600/30 shrink-0 text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className={`text-lg font-black tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  1-Click AI Proposal &amp; SOW Engine
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                  isLight
                    ? 'bg-purple-100 text-purple-900 border-purple-300'
                    : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                }`}>
                  Gemini Flash 2.5
                </span>
              </div>
              <p className={`text-xs font-semibold mt-0.5 ${isLight ? 'text-slate-600' : 'text-gray-400'}`}>
                {company ? `Tailored for ${company} (${leadName})` : 'Generate an executive-grade proposal & milestone roadmap'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                isLight
                  ? 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-600 hover:text-slate-900'
                  : 'bg-white/5 border-white/10 hover:bg-white/10 text-gray-400 hover:text-white'
              }`}
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8 space-y-6 scrollbar-thin scrollbar-thumb-purple-500/30">

          {/* Quick Lead Input Bar */}
          <div
            className={`p-5 rounded-2xl border space-y-4 transition-colors ${
              isLight
                ? 'bg-purple-50/50 border-purple-200/80 shadow-sm'
                : 'bg-white/[0.03] border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-black uppercase tracking-wider flex items-center gap-2 ${
                isLight ? 'text-purple-900' : 'text-purple-300'
              }`}>
                <Building2 className="w-4 h-4 text-cyan-500" /> Client &amp; Scope Parameters
              </span>
              <button
                onClick={handleGenerateProposal}
                disabled={generating}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-cyan-500 text-white font-extrabold text-xs shadow-md shadow-purple-600/30 hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Architecting SOW...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>{proposal ? 'Regenerate Proposal' : 'Generate Proposal'}</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className={`text-[10px] font-extrabold uppercase tracking-wider block mb-1 ${
                  isLight ? 'text-slate-700' : 'text-gray-400'
                }`}>
                  Company / Brand
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={e => setCompany(e.target.value)}
                  placeholder="e.g. Acme Health"
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold outline-none border transition-all ${
                    isLight
                      ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-purple-600 shadow-sm'
                      : 'bg-black/40 border-white/10 text-white placeholder:text-gray-500 focus:border-purple-500'
                  }`}
                />
              </div>

              <div>
                <label className={`text-[10px] font-extrabold uppercase tracking-wider block mb-1 ${
                  isLight ? 'text-slate-700' : 'text-gray-400'
                }`}>
                  Contact Name
                </label>
                <input
                  type="text"
                  value={leadName}
                  onChange={e => setLeadName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold outline-none border transition-all ${
                    isLight
                      ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-purple-600 shadow-sm'
                      : 'bg-black/40 border-white/10 text-white placeholder:text-gray-500 focus:border-purple-500'
                  }`}
                />
              </div>

              <div>
                <label className={`text-[10px] font-extrabold uppercase tracking-wider block mb-1 ${
                  isLight ? 'text-slate-700' : 'text-gray-400'
                }`}>
                  Target Budget Scope
                </label>
                <input
                  type="text"
                  value={budget}
                  onChange={e => setBudget(e.target.value)}
                  placeholder="e.g. $5,000 / $10,000"
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold outline-none border transition-all ${
                    isLight
                      ? 'bg-white border-slate-300 text-emerald-700 placeholder:text-slate-400 focus:border-purple-600 shadow-sm'
                      : 'bg-black/40 border-white/10 text-emerald-400 placeholder:text-gray-500 focus:border-purple-500'
                  }`}
                />
              </div>
            </div>

            {/* Custom Scope Notes Input */}
            <div>
              <label className={`text-[10px] font-extrabold uppercase tracking-wider block mb-1 ${
                isLight ? 'text-slate-700' : 'text-gray-400'
              }`}>
                Custom Agency Focus / Strategic Directives (Optional)
              </label>
              <input
                type="text"
                value={customScopeNotes}
                onChange={e => setCustomScopeNotes(e.target.value)}
                placeholder="e.g. Focus heavily on mobile conversion rate, React Three Fiber animations, and 7-day delivery"
                className={`w-full rounded-xl px-3 py-2 text-xs font-medium outline-none border transition-all ${
                  isLight
                    ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-purple-600 shadow-sm'
                    : 'bg-black/40 border-white/10 text-gray-200 placeholder:text-gray-500 focus:border-purple-500'
                }`}
              />
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
              {error}
            </div>
          )}

          {/* Proposal Tabs Navigation */}
          {proposal && (
            <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${
              isLight ? 'border-slate-200' : 'border-white/10'
            }`}>
              <div className={`flex items-center gap-1.5 p-1 rounded-xl border ${
                isLight ? 'bg-slate-100 border-slate-200' : 'bg-black/40 border-white/10'
              }`}>
                <button
                  onClick={() => setActiveViewTab('preview')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    activeViewTab === 'preview'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Executive SOW Preview
                </button>
                <button
                  onClick={() => setActiveViewTab('email')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    activeViewTab === 'email'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Client Outreach Email
                </button>
                <button
                  onClick={() => setActiveViewTab('markdown')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    activeViewTab === 'markdown'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Raw Markdown SOW
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopy(proposal.formattedMarkdown, 'markdown')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isLight
                      ? 'bg-white border-slate-300 hover:bg-purple-50 text-slate-800 shadow-sm'
                      : 'bg-white/5 border-white/10 hover:bg-white/10 text-gray-300 hover:text-white'
                  }`}
                  title="Copy formatted markdown"
                >
                  {copiedType === 'markdown' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedType === 'markdown' ? 'Copied SOW' : 'Copy SOW'}</span>
                </button>

                <button
                  onClick={handlePrint}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isLight
                      ? 'bg-white border-slate-300 hover:bg-purple-50 text-slate-800 shadow-sm'
                      : 'bg-white/5 border-white/10 hover:bg-white/10 text-gray-300 hover:text-white'
                  }`}
                  title="Print / Save as PDF"
                >
                  <Printer className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>Print PDF</span>
                </button>

                {initialLead && onMarkProposalSent && initialLead.status !== 'proposal' && (
                  <button
                    onClick={handleMarkSent}
                    disabled={updatingCrm}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-all cursor-pointer disabled:opacity-50 shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Mark Stage: Proposal Sent</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB 1: EXECUTIVE SOW PREVIEW (PRINTABLE) */}
          {proposal && activeViewTab === 'preview' && (
            <div
              id="printable-proposal"
              className={`space-y-6 p-6 sm:p-8 rounded-3xl border transition-colors ${
                isLight
                  ? 'bg-white border-slate-200 text-slate-900 shadow-lg'
                  : 'bg-black/40 border-white/10 text-white'
              }`}
            >
              {/* Proposal Header */}
              <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b ${
                isLight ? 'border-slate-200' : 'border-white/10'
              }`}>
                <div className="space-y-1">
                  <span className={`text-[10px] font-black uppercase tracking-widest ${
                    isLight ? 'text-purple-700' : 'text-purple-400'
                  }`}>
                    VELNORA &bull; Growth Architecture SOW
                  </span>
                  <h2 className={`text-xl sm:text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {proposal.title}
                  </h2>
                  <div className={`flex flex-wrap items-center gap-3 text-xs font-semibold pt-1 ${
                    isLight ? 'text-slate-600' : 'text-gray-400'
                  }`}>
                    <span>Target: <strong className={isLight ? 'text-slate-900' : 'text-white'}>{proposal.targetCompany}</strong></span>
                    <span>&bull;</span>
                    <span>Lead: <strong className={isLight ? 'text-slate-900' : 'text-white'}>{proposal.contactPerson}</strong></span>
                    <span>&bull;</span>
                    <span>Date: <strong className={isLight ? 'text-slate-900' : 'text-white'}>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</strong></span>
                  </div>
                </div>

                <div className={`p-3 rounded-2xl border text-right shrink-0 ${
                  isLight
                    ? 'bg-purple-50 border-purple-200 text-slate-900 shadow-sm'
                    : 'bg-purple-500/10 border-purple-500/30'
                }`}>
                  <span className={`text-[10px] font-bold block uppercase ${
                    isLight ? 'text-slate-500' : 'text-gray-400'
                  }`}>
                    Estimated Investment
                  </span>
                  <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">{budget || '$5,000'}</span>
                </div>
              </div>

              {/* Executive Summary */}
              <div className="space-y-2">
                <h4 className={`text-xs font-black uppercase tracking-wider ${
                  isLight ? 'text-purple-900' : 'text-purple-300'
                }`}>
                  1. Executive Summary
                </h4>
                <p className={`text-xs leading-relaxed font-medium p-4 rounded-2xl border ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-800'
                    : 'bg-white/[0.02] border-white/5 text-gray-300'
                }`}>
                  {proposal.executiveSummary}
                </p>
              </div>

              {/* Strategic Objectives */}
              <div className="space-y-2">
                <h4 className={`text-xs font-black uppercase tracking-wider ${
                  isLight ? 'text-cyan-900' : 'text-cyan-300'
                }`}>
                  2. Strategic Growth Objectives
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {proposal.objectives.map((obj, i) => (
                    <div
                      key={i}
                      className={`p-3.5 rounded-2xl border flex items-start gap-2.5 ${
                        isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-800'
                          : 'bg-white/[0.02] border-white/5 text-gray-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
                      <span className="text-xs font-bold leading-snug">{obj}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Categorized Deliverables Matrix */}
              <div className="space-y-3">
                <h4 className={`text-xs font-black uppercase tracking-wider ${
                  isLight ? 'text-pink-900' : 'text-pink-300'
                }`}>
                  3. Scope of Deliverables Matrix
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {proposal.deliverables.map((del, i) => (
                    <div
                      key={i}
                      className={`p-4 rounded-2xl border space-y-2 ${
                        isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-900'
                          : 'bg-white/[0.03] border-white/10 text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{del.category}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          isLight
                            ? 'bg-cyan-100 text-cyan-900 border-cyan-300'
                            : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
                        }`}>
                          {del.timeline}
                        </span>
                      </div>
                      <ul className="space-y-1.5 pt-1">
                        {del.items.map((item, j) => (
                          <li key={j} className={`text-xs flex items-start gap-2 ${
                            isLight ? 'text-slate-700 font-medium' : 'text-gray-300'
                          }`}>
                            <span className="text-purple-600 dark:text-purple-400 font-bold">&bull;</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sprint Phases Timeline */}
              <div className="space-y-3">
                <h4 className={`text-xs font-black uppercase tracking-wider ${
                  isLight ? 'text-amber-900' : 'text-amber-300'
                }`}>
                  4. Sprint Roadmap &amp; Milestone Timeline
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {proposal.sprintPhases.map((phase, i) => (
                    <div
                      key={i}
                      className={`p-4 rounded-2xl border space-y-2 ${
                        isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-900'
                          : 'bg-white/[0.03] border-white/10 text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-black ${
                          isLight ? 'text-amber-800' : 'text-amber-400'
                        }`}>
                          {phase.phase}
                        </span>
                        <span className={`text-[10px] font-mono font-bold ${
                          isLight ? 'text-slate-500' : 'text-gray-400'
                        }`}>
                          {phase.duration}
                        </span>
                      </div>
                      <p className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{phase.keyMilestone}</p>
                      <ul className={`space-y-1 pt-1 text-[11px] font-medium ${
                        isLight ? 'text-slate-600' : 'text-gray-400'
                      }`}>
                        {phase.deliverables.map((d, k) => (
                          <li key={k}>&bull; {d}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Investment & Stripe Payment Link Generator */}
              <div className="space-y-3">
                <h4 className={`text-xs font-black uppercase tracking-wider ${
                  isLight ? 'text-emerald-900' : 'text-emerald-300'
                }`}>
                  5. Investment &amp; Checkout Link
                </h4>
                <div
                  className={`p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                    isLight
                      ? 'bg-gradient-to-br from-purple-50 to-emerald-50 border-emerald-300 text-slate-900 shadow-sm'
                      : 'bg-gradient-to-br from-purple-950/40 to-emerald-950/30 border-emerald-500/30 text-white'
                  }`}
                >
                  <div>
                    <span className={`text-xs font-bold block ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                      Agreed Sprint Investment Tier
                    </span>
                    <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{budget || '$5,000'}</span>
                    <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
                      50% Sprint Kickoff Deposit &bull; 50% Final Milestone Signoff
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopy(`https://buy.stripe.com/velnora-sprint-${encodeURIComponent(company || 'client')}`, 'link')}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4 text-amber-300" />
                      <span>{copiedType === 'link' ? 'Copied Stripe Link' : 'Copy Stripe Checkout Link'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Guarantees */}
              <div
                className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs font-bold ${
                  isLight
                    ? 'bg-purple-50/50 border-purple-200 text-slate-800'
                    : 'bg-white/[0.02] border-white/5 text-gray-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>100% IP &amp; Source Code Ownership</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>48-72h Rapid First Drafts</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Private Workspace Portal &amp; 1-Click Approvals</span>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: CLIENT OUTREACH EMAIL */}
          {proposal && activeViewTab === 'email' && (
            <div
              className={`space-y-4 p-6 rounded-3xl border transition-colors ${
                isLight
                  ? 'bg-white border-slate-200 text-slate-900 shadow-md'
                  : 'bg-black/40 border-white/10 text-white'
              }`}
            >
              <div className={`flex items-center justify-between pb-3 border-b ${
                isLight ? 'border-slate-200' : 'border-white/10'
              }`}>
                <div>
                  <span className={`text-[10px] font-black uppercase tracking-wider block ${
                    isLight ? 'text-purple-700' : 'text-purple-400'
                  }`}>
                    Email Recipient
                  </span>
                  <span className={`text-xs font-mono font-bold ${
                    isLight ? 'text-cyan-700' : 'text-cyan-300'
                  }`}>
                    {email || 'client@company.com'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(proposal.emailDraft.body, 'email')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      isLight
                        ? 'bg-slate-100 border-slate-300 hover:bg-purple-50 text-slate-800 shadow-sm'
                        : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                    }`}
                  >
                    {copiedType === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedType === 'email' ? 'Copied Email' : 'Copy Email Body'}</span>
                  </button>

                  <button
                    onClick={handleOpenEmailClient}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Email App</span>
                  </button>
                </div>
              </div>

              <div>
                <label className={`text-[10px] font-extrabold uppercase tracking-wider block mb-1 ${
                  isLight ? 'text-slate-700' : 'text-gray-400'
                }`}>
                  Subject Line
                </label>
                <input
                  type="text"
                  readOnly
                  value={proposal.emailDraft.subject}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold border outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900 shadow-inner'
                      : 'bg-white/[0.04] border-white/10 text-white'
                  }`}
                />
              </div>

              <div>
                <label className={`text-[10px] font-extrabold uppercase tracking-wider block mb-1 ${
                  isLight ? 'text-slate-700' : 'text-gray-400'
                }`}>
                  Email Body
                </label>
                <textarea
                  rows={10}
                  readOnly
                  value={proposal.emailDraft.body}
                  className={`w-full rounded-xl p-4 text-xs font-medium leading-relaxed outline-none border ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900 shadow-inner'
                      : 'bg-white/[0.04] border-white/10 text-gray-200'
                  }`}
                />
              </div>
            </div>
          )}

          {/* TAB 3: RAW MARKDOWN SOW */}
          {proposal && activeViewTab === 'markdown' && (
            <div
              className={`space-y-4 p-6 rounded-3xl border transition-colors ${
                isLight
                  ? 'bg-white border-slate-200 text-slate-900 shadow-md'
                  : 'bg-black/40 border-white/10 text-white'
              }`}
            >
              <div className={`flex items-center justify-between pb-3 border-b ${
                isLight ? 'border-slate-200' : 'border-white/10'
              }`}>
                <span className={`text-xs font-bold ${isLight ? 'text-slate-600' : 'text-gray-400'}`}>
                  Ready to paste into Notion, Google Docs, or client communications
                </span>
                <button
                  onClick={() => handleCopy(proposal.formattedMarkdown, 'markdown')}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                >
                  {copiedType === 'markdown' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedType === 'markdown' ? 'Copied' : 'Copy All Markdown'}</span>
                </button>
              </div>

              <textarea
                rows={16}
                readOnly
                value={proposal.formattedMarkdown}
                className={`w-full rounded-2xl p-4 text-xs font-mono leading-relaxed outline-none border ${
                  isLight
                    ? 'bg-slate-50 border-slate-300 text-slate-900 shadow-inner'
                    : 'bg-white/[0.04] border-white/10 text-gray-200'
                }`}
              />
            </div>
          )}

        </div>
      </div>
    </div>,
    document.body
  );
}
