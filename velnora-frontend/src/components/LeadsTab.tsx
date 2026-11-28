'use client';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, RefreshCw, Mail, Calendar, Building2, User, Trophy, ExternalLink, X, FileText, Info, Copy, Check, ShieldCheck, KeyRound, Sparkles } from 'lucide-react';
import { crmApi, type Lead, type ClientCredentialsResponse } from '@/lib/api';
import { useLenis } from 'lenis/react';
import AIProposalModal from './AIProposalModal';

interface LeadsTabProps {
  token: string;
  onRefreshParent: () => void;
}

const STATUS_LABELS: Record<Lead['status'], string> = {
  new: 'New Inquiry',
  contacted: 'Contacted',
  proposal: 'Proposal Sent',
  won: 'Client Won 🎉',
  lost: 'Closed / Lost',
};

const STATUS_BADGES: Record<Lead['status'], string> = {
  new: 'bg-blue-500/15 text-blue-800 dark:text-blue-400 border-blue-500/30',
  contacted: 'bg-yellow-500/15 text-amber-800 dark:text-yellow-400 border-yellow-500/30',
  proposal: 'bg-purple-500/15 text-purple-800 dark:text-purple-400 border-purple-500/30',
  won: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border-emerald-500/30',
  lost: 'bg-red-500/15 text-red-800 dark:text-red-400 border-red-500/30',
};

function parseLeadServices(message: string): string[] {
  if (!message) return [];
  for (const line of message.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('Services of Interest:')) {
      const rest = trimmed.replace('Services of Interest:', '').trim();
      if (!rest || rest === 'None selected' || rest === 'Not specified') return [];
      return rest
        .split(',')
        .map(s => s.trim())
        .filter(s => s && s.toLowerCase() !== 'premium' && s.toLowerCase() !== 'none selected');
    }
  }
  return [];
}

export default function LeadsTab({ token, onRefreshParent }: LeadsTabProps) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingLeadId, setUpdatingLeadId] = useState<number | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [selectedServicesStatus, setSelectedServicesStatus] = useState<Record<string, 'accepted' | 'rejected'>>({});
  const [adminScopeNote, setAdminScopeNote] = useState('');
  const [provisionedCreds, setProvisionedCreds] = useState<ClientCredentialsResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  // AI Proposal Modal State
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [proposalLead, setProposalLead] = useState<Lead | null>(null);

  const openProposalForLead = (lead: Lead) => {
    setProposalLead(lead);
    setIsProposalModalOpen(true);
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  const openLeadModal = (lead: Lead) => {
    setSelectedLead(lead);
    const svcs = parseLeadServices(lead.message);
    const initial: Record<string, 'accepted' | 'rejected'> = {};
    svcs.forEach(s => {
      initial[s] = 'accepted';
    });
    setSelectedServicesStatus(initial);
    setAdminScopeNote('');
  };

  const fetchLeads = async () => {
    try {
      const data = await crmApi.listLeads(token);
      setLeads(data || []);
    } catch (err) {
      console.error('Failed to list leads:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  // Stop Lenis smooth scroll while Lead Details modal is open so wheel/touchpad scrolling works natively
  const lenis = useLenis();
  useEffect(() => {
    if (!selectedLead || !lenis) return;
    lenis.stop();
    return () => { lenis.start(); };
  }, [selectedLead, lenis]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchLeads();
  };

  const handleStatusChange = async (id: number, status: Lead['status']) => {
    setUpdatingLeadId(id);
    try {
      await crmApi.updateLeadStatus(token, id, status);
      await fetchLeads();
      onRefreshParent();
    } catch (err) {
      console.error('Failed to update lead status:', err);
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const handleMarkWon = async (id: number) => {
    const accepted = Object.keys(selectedServicesStatus).filter(s => selectedServicesStatus[s] === 'accepted');
    const rejected = Object.keys(selectedServicesStatus).filter(s => selectedServicesStatus[s] === 'rejected');

    let confirmMsg = 'Marking this lead as WON will provision an active client account and initialize creative briefs for approved services. Proceed?';
    if (rejected.length > 0) {
      confirmMsg = `You are approving ${accepted.length} deliverable(s) (${accepted.join(', ')}) and rejecting ${rejected.length} deliverable(s) (${rejected.join(', ')}). Proceed?`;
    }

    if (!confirm(confirmMsg)) return;
    setUpdatingLeadId(id);
    try {
      const res = await crmApi.markLeadWon(token, id, {
        accepted_services: accepted.length > 0 ? accepted : undefined,
        rejected_services: rejected.length > 0 ? rejected : undefined,
        admin_notes: adminScopeNote.trim() || undefined,
      });
      if (res?.credentials) {
        setProvisionedCreds(res.credentials);
      }
      await fetchLeads();
      onRefreshParent();
      setSelectedLead(null);
    } catch (err) {
      console.error('Failed to mark lead as won:', err);
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const handleCopyCredentials = () => {
    if (!provisionedCreds) return;
    const text = `VELNORA Client Account Access\nClient ID: ${provisionedCreds.client_code}\nUsername: ${provisionedCreds.username}\nPortal Login: ${window.location.origin}/login`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            Client Inquiries &amp; Leads
          </h2>
          <p className="text-xs text-slate-600 dark:text-gray-400 mt-1 font-medium">Review contact forms and service interest requests submitted from the VELNORA landing page.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/5 border border-slate-200/90 dark:border-white/10 text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors flex items-center gap-2 text-xs font-bold shadow-sm cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Leads
        </button>
      </div>

      {/* Target Launch Timeline Legend Bar — Borderless & Transparent */}
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs py-1">
        <span className="text-[10px] font-black uppercase tracking-widest text-purple-700 dark:text-purple-300 flex items-center gap-1.5 shrink-0">
          <Info className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" /> Target Timeline Legend:
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border uppercase tracking-wider bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-300">
          ⚡ ASAP (Within 1–2 weeks)
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border uppercase tracking-wider bg-cyan-500/15 border-cyan-500/30 text-cyan-800 dark:text-cyan-300">
          ⏱️ Standard (2–4 weeks)
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border uppercase tracking-wider bg-purple-500/15 border-purple-500/30 text-purple-800 dark:text-purple-300">
          🗓️ Flexible (1–2 months)
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border uppercase tracking-wider bg-blue-500/15 border-blue-500/30 text-blue-800 dark:text-blue-300">
          📌 Planning for Next Quarter
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-purple-600 dark:text-purple-500 animate-spin" />
        </div>
      ) : leads.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-slate-300 dark:border-white/10 rounded-2xl bg-white/50 dark:bg-white/[0.01]">
          <p className="text-slate-600 dark:text-gray-400 text-sm font-medium">No client submissions found. Submit the contact form on the home page to test lead routing.</p>
        </div>
      ) : (
        <div
          className="overflow-hidden rounded-2xl glass-panel bg-white/80 dark:bg-[rgba(255,255,255,0.06)] border border-slate-200/90 dark:border-white/12 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.35)]"
        >
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[760px] text-left border-collapse table-auto">
              <thead>
                <tr className="border-b border-slate-200/90 dark:border-white/[0.06] bg-slate-50/80 dark:bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-600 dark:text-gray-400 font-black">
                  <th className="px-4 py-3.5">Client / Lead</th>
                  <th className="px-3 py-3.5">Target Timeline</th>
                  <th className="px-3 py-3.5">Budget / Plan</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-3 py-3.5">Received</th>
                  <th className="px-4 py-3.5 text-right">Actions &amp; Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.04] text-sm text-slate-800 dark:text-gray-300">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors group">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          onClick={() => openLeadModal(lead)}
                          className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-500/20 flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
                        >
                          <User className="w-3.5 h-3.5 text-purple-600 dark:text-purple-300" />
                        </div>
                        <div>
                          <div className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-1.5 lead-name">
                            {lead.name}
                            <button
                              onClick={() => openLeadModal(lead)}
                              className="p-0.5 hover:bg-purple-100 dark:hover:bg-white/10 rounded text-purple-600 dark:text-purple-400 transition-colors cursor-pointer"
                              title="View and review lead deliverables"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-gray-400 flex items-center gap-1 mt-0.5 font-medium">
                            <span className="truncate max-w-[150px]">{lead.email}</span>
                            {lead.company && (
                              <>
                                <span className="w-1 h-1 rounded-full bg-slate-400 dark:bg-gray-700 shrink-0" />
                                <span className="truncate max-w-[120px] font-semibold text-slate-600 dark:text-gray-300">
                                  {lead.company}
                                </span>
                              </>
                            )}
                          </div>
                          {/* Services / Work Pills */}
                          {(() => {
                            if (!lead.message) return null;
                            const match = lead.message.match(/Services of Interest:\s*([^\n]+)/i);
                            if (!match || !match[1]) return null;
                            const services = match[1].split(',').map(s => s.trim()).filter(Boolean);
                            return (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {services.slice(0, 2).map((svc, i) => (
                                  <span key={i} className="px-1.5 py-0.2 rounded text-[8.5px] font-extrabold bg-purple-500/10 dark:bg-purple-950/40 border border-purple-500/20 text-purple-700 dark:text-purple-300">
                                    {svc}
                                  </span>
                                ))}
                                {services.length > 2 && (
                                  <span className="px-1 py-0.2 rounded text-[8.5px] font-bold bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-gray-400">
                                    +{services.length - 2}
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {(() => {
                        const t = lead.timeline || 'Standard (2–4 weeks)';
                        if (t.includes('ASAP') || t.includes('1–2 weeks')) {
                          return (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border uppercase tracking-wider bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-300">
                              ⚡ {t}
                            </span>
                          );
                        }
                        if (t.includes('Standard') || t.includes('2–4 weeks')) {
                          return (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border uppercase tracking-wider bg-cyan-500/15 border-cyan-500/30 text-cyan-800 dark:text-cyan-300">
                              ⏱️ {t}
                            </span>
                          );
                        }
                        if (t.includes('Flexible') || t.includes('1–2 months')) {
                          return (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border uppercase tracking-wider bg-purple-500/15 border-purple-500/30 text-purple-800 dark:text-purple-300">
                              🗓️ {t}
                            </span>
                          );
                        }
                        return (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border uppercase tracking-wider bg-blue-500/15 border-blue-500/30 text-blue-800 dark:text-blue-300">
                            📌 {t}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-3 py-3.5 font-mono text-xs whitespace-nowrap">
                      {(() => {
                        if (!lead.budget) return <span className="text-slate-400 dark:text-gray-600">Not specified</span>;
                        const b = lead.budget;
                        const isHigh = b.includes('50,000+') || b.includes('350,000+') || b.includes('4,500+') || b.includes('1,000+');
                        const isMid = b.includes('25,000') || b.includes('150,000') || b.includes('1,800') || b.includes('500');

                        if (isHigh) {
                          return (
                            <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border bg-emerald-500/15 border-emerald-500/30 text-emerald-800 dark:text-emerald-300">
                              🔥 {b}
                            </span>
                          );
                        }
                        if (isMid) {
                          return (
                            <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border bg-purple-500/15 border-purple-500/30 text-purple-800 dark:text-purple-300">
                              ✨ {b}
                            </span>
                          );
                        }
                        return <span className="text-purple-700 dark:text-purple-300 font-extrabold text-xs">{b}</span>;
                      })()}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border uppercase tracking-wider ${STATUS_BADGES[lead.status] || ''}`}>
                        {STATUS_LABELS[lead.status] || lead.status}
                      </span>
                      {lead.status === 'won' && (
                        <span className="block text-[9px] text-emerald-700 dark:text-emerald-400 font-bold mt-0.5">
                          ✓ Workspace Active
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-xs text-slate-500 dark:text-gray-400 font-medium whitespace-nowrap">
                      <div className="flex items-center gap-1 text-[11px]">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {new Date(lead.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openProposalForLead(lead)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-500/15 border border-purple-500/30 hover:bg-purple-500/25 text-purple-800 dark:text-purple-300 text-[11px] font-black transition-all hover:scale-[1.02] cursor-pointer shadow-sm"
                          title="Generate Tailored AI Proposal & Scope-of-Work"
                        >
                          <Sparkles className="w-3 h-3 text-amber-400" /> AI Proposal
                        </button>
                        {lead.status !== 'won' && lead.status !== 'lost' && (
                          <button
                            onClick={() => openLeadModal(lead)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-400 text-[11px] font-black transition-all hover:scale-[1.02] cursor-pointer shadow-sm"
                            title="Review Deliverables & Mark Lead as Won"
                            disabled={updatingLeadId === lead.id}
                          >
                            <Trophy className="w-3 h-3" /> Review &amp; Approve
                          </button>
                        )}
                        <select
                          value={lead.status}
                          disabled={updatingLeadId === lead.id}
                          onChange={(e) => handleStatusChange(lead.id, e.target.value as Lead['status'])}
                          className="w-[110px] bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 hover:border-purple-500 rounded-xl px-2 py-1.5 text-[11px] text-slate-800 dark:text-gray-300 outline-none transition-all cursor-pointer font-bold shadow-sm"
                        >
                          <option value="new" className="bg-white dark:bg-gray-900 text-slate-900 dark:text-white">Stage: New</option>
                          <option value="contacted" className="bg-white dark:bg-gray-900 text-slate-900 dark:text-white">Stage: Contacted</option>
                          <option value="proposal" className="bg-white dark:bg-gray-900 text-slate-900 dark:text-white">Stage: Proposal</option>
                          <option value="won" className="bg-white dark:bg-gray-900 text-slate-900 dark:text-white" disabled>Stage: Won</option>
                          <option value="lost" className="bg-white dark:bg-gray-900 text-slate-900 dark:text-white">Stage: Lost / Closed</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Lead Details Modal — Unified Sleek Creative Delivery Form Design */}
      {mounted && selectedLead && createPortal(
        <div
          className="fixed inset-0 z-[9999] overflow-y-auto flex items-center justify-center p-4 sm:p-6"
          style={{ backgroundColor: 'rgba(5, 0, 15, 0.82)', backdropFilter: 'blur(12px)' }}
          onWheel={e => e.stopPropagation()}
          onTouchMove={e => e.stopPropagation()}
        >
          {/* Dark Backdrop Overlay */}
          <div
            className="fixed inset-0"
            onClick={() => setSelectedLead(null)}
          />

          {/* Modal Container */}
          <div
            className="relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-2xl transition-all duration-300 border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c051d] text-slate-900 dark:text-white shadow-[0_25px_70px_rgba(124,58,237,0.3)] space-y-5"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="shrink-0 flex items-start justify-between pb-4 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0 shadow-inner">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                    Review Lead Deliverables &amp; Scope
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 font-semibold mt-0.5">
                    Inquiry Record #{selectedLead.id} &bull; {selectedLead.name} {selectedLead.company ? `(${selectedLead.company})` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const l = selectedLead;
                    setSelectedLead(null);
                    openProposalForLead(l);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold shadow-md shadow-purple-600/30 hover:opacity-95 transition-all cursor-pointer"
                  title="Generate Tailored AI Proposal"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>AI Proposal &amp; SOW</span>
                </button>
                <button
                  onClick={() => setSelectedLead(null)}
                  className="p-2.5 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer outline-none"
                  title="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Details Body — Single Smooth Track without Nested Clutter */}
            <div className="min-h-0 flex-1 overflow-y-auto pr-2 space-y-4 text-sm scrollbar-thin scrollbar-thumb-purple-500/20">
              {/* Metadata Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 flex items-center gap-1.5 mb-1">
                    <User className="w-3.5 h-3.5" /> Contact Name
                  </span>
                  <p className="font-black text-xs text-slate-900 dark:text-white">{selectedLead.name}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 flex items-center gap-1.5 mb-1">
                    <Mail className="w-3.5 h-3.5" /> Email Address
                  </span>
                  <p className="font-mono font-bold text-xs text-purple-700 dark:text-cyan-300 truncate select-all">{selectedLead.email}</p>
                </div>

                {selectedLead.company && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                    <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 flex items-center gap-1.5 mb-1">
                      <Building2 className="w-3.5 h-3.5" /> Company / Organization
                    </span>
                    <p className="font-extrabold text-xs text-slate-900 dark:text-white">{selectedLead.company}</p>
                  </div>
                )}

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 flex items-center gap-1.5 mb-1">
                    💰 Budget Scope
                  </span>
                  <p className="font-black text-xs text-emerald-600 dark:text-emerald-400">{selectedLead.budget || 'None Specified'}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 flex items-center gap-1.5 mb-1">
                    ⏱️ Target Launch Timeline
                  </span>
                  <p className="font-extrabold text-xs text-cyan-600 dark:text-cyan-400">{selectedLead.timeline || 'Standard (2–4 weeks)'}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 flex items-center gap-1.5 mb-1">
                    📍 Location &amp; IP Trace
                  </span>
                  <p className="font-bold text-xs text-slate-700 dark:text-gray-300">
                    {selectedLead.region || 'India'} &bull; {selectedLead.ip_location || 'Local Dev'}
                  </p>
                </div>
              </div>

              {/* Submitted Message Body */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 block mb-2">
                  Client Proposal Requirements:
                </span>
                <div className="text-xs text-slate-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed max-h-[140px] overflow-y-auto pr-1 font-medium scrollbar-thin scrollbar-thumb-purple-500/20">
                  {selectedLead.message || 'No additional message was submitted.'}
                </div>
              </div>

              {/* Deliverables Approval Matrix — Form Styled Like Creative Asset Delivery */}
              {selectedLead.status !== 'won' && (
                <div className="p-5 rounded-2xl bg-purple-500/5 dark:bg-white/[0.03] border border-purple-500/25 space-y-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest font-black text-purple-600 dark:text-purple-400 block">
                      🎯 Deliverables Approval Matrix
                    </span>
                    <p className="text-xs text-slate-500 dark:text-gray-400 font-medium mt-0.5">
                      Select which deliverables to accept for active brief creation and which to reject/defer:
                    </p>
                  </div>

                  {/* Services List */}
                  <div className="space-y-2 pt-1">
                    {Object.keys(selectedServicesStatus).length > 0 ? (
                      Object.keys(selectedServicesStatus).map(svc => {
                        const isAccepted = selectedServicesStatus[svc] === 'accepted';
                        return (
                          <div
                            key={svc}
                            className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${isAccepted
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-300 shadow-sm'
                                : 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-300 opacity-80'
                              }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <div className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${isAccepted ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                                }`}>
                                {isAccepted ? '✓' : '✕'}
                              </div>
                              <div>
                                <p className="font-black text-xs text-slate-900 dark:text-white">{svc}</p>
                                <span className={`text-[9px] font-extrabold uppercase tracking-wider ${isAccepted ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                  }`}>
                                  {isAccepted ? 'Approved for execution' : 'Deferred / Out of Scope'}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedServicesStatus(prev => ({ ...prev, [svc]: 'accepted' }))}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${isAccepted
                                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                                    : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-gray-400 hover:bg-slate-300 dark:hover:bg-white/20'
                                  }`}
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedServicesStatus(prev => ({ ...prev, [svc]: 'rejected' }))}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${!isAccepted
                                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                                    : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-gray-400 hover:bg-slate-300 dark:hover:bg-white/20'
                                  }`}
                              >
                                Defer
                              </button>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-gray-400 italic">No specific multi-services parsed. Full project scope will be approved as a primary campaign.</p>
                    )}
                  </div>

                  {/* Admin Scope Note */}
                  <div className="pt-2">
                    <label className="text-[10px] uppercase tracking-widest font-black text-purple-600 dark:text-purple-400 block mb-1.5">
                      Agency Scope Note (Included in Client Approval Email):
                    </label>
                    <textarea
                      rows={2}
                      value={adminScopeNote}
                      onChange={e => setAdminScopeNote(e.target.value)}
                      placeholder="e.g. We will begin with Landing Page and Brand Identity; video editing will be scheduled for Phase 2."
                      className="w-full text-xs p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30 focus:outline-none focus:border-purple-500 resize-none font-medium placeholder:text-slate-400 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Fixed Footer Buttons */}
            <div className="shrink-0 flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
              <button
                onClick={() => setSelectedLead(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-gray-300 font-extrabold text-xs hover:bg-slate-200 dark:hover:bg-white/10 transition-all cursor-pointer"
              >
                Close
              </button>
              {selectedLead.status !== 'won' && (
                <button
                  onClick={() => handleMarkWon(selectedLead.id)}
                  disabled={updatingLeadId === selectedLead.id}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-emerald-600 hover:opacity-95 text-white font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-600/30 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {updatingLeadId === selectedLead.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trophy className="w-4 h-4" />
                  )}
                  Approve Selected Scope &amp; Mark Won 🎉
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Provisioned Client Credentials Modal Portal */}
      {mounted && provisionedCreds && createPortal(
        <div
          className="fixed inset-0 z-[10000] overflow-y-auto flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(5, 0, 15, 0.85)', backdropFilter: 'blur(12px)' }}
          onWheel={e => e.stopPropagation()}
        >
          <div
            className="fixed inset-0 bg-slate-900/60 dark:bg-black/85 backdrop-blur-md"
            onClick={() => setProvisionedCreds(null)}
          />

          <div
            className="lead-modal relative z-10 w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-2xl transition-all duration-300 shadow-[0_25px_70px_rgba(124,58,237,0.25)] space-y-6 border"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-4 border-b border-purple-500/25">
              <div className="flex items-center gap-3.5">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-inner ${provisionedCreds.is_new_account
                    ? 'bg-purple-500/20 border border-purple-500/40 text-purple-400'
                    : 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-400'
                  }`}>
                  {provisionedCreds.is_new_account ? (
                    <KeyRound className="w-6 h-6 text-purple-400" />
                  ) : (
                    <Building2 className="w-6 h-6 text-emerald-400" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-black tracking-tight text-white dark:text-white light:text-slate-900">
                    {provisionedCreds.is_new_account ? 'New Client Provisioned! 🚀' : 'Workspace Activated! 📁'}
                  </h3>
                  <p className="text-xs font-black uppercase tracking-wider text-purple-400 dark:text-purple-300 mt-0.5">
                    {provisionedCreds.is_new_account ? 'Lead Approved & New Account Created' : 'Lead Approved & Linked to Existing Client'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setProvisionedCreds(null)}
                className="p-2 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-gray-300 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-medium leading-relaxed text-slate-700 dark:text-gray-200">
              {provisionedCreds.is_new_account
                ? 'This lead was converted into a new Client account. Account details have been saved:'
                : 'This proposal was approved and linked to the existing client profile. Deliverables are now live in their workspace:'}
            </p>

            <div className="lead-message-box p-5 rounded-2xl space-y-3.5 font-mono text-xs shadow-inner">
              <div className="flex justify-between items-center pb-2.5 border-b border-purple-500/20">
                <span className="lead-label font-sans font-bold text-xs">Client Code / ID:</span>
                <span className="font-black text-sm px-3 py-1 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300 dark:text-cyan-300">
                  {provisionedCreds.client_code}
                </span>
              </div>
              <div className="flex justify-between items-center pb-2.5 border-b border-purple-500/20">
                <span className="lead-label font-sans font-bold text-xs">Username / Email:</span>
                <span className="lead-email font-mono font-bold text-xs select-all">
                  {provisionedCreds.username}
                </span>
              </div>
              <div className="flex items-center gap-2 pt-1 font-sans text-xs text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  {provisionedCreds.is_new_account
                    ? 'Temporary password and password setup link were emailed directly to the client.'
                    : 'Linked to active client account. Client can access deliverables using their existing credentials.'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleCopyCredentials}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-600/30 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Details Copied!' : 'Copy Client ID & Username'}
              </button>
              <button
                onClick={() => setProvisionedCreds(null)}
                className="px-6 py-3.5 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-white/5 text-slate-800 dark:text-gray-200 font-extrabold text-xs hover:bg-slate-200 dark:hover:bg-white/10 transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 1-Click AI Proposal & SOW Generator Modal */}
      <AIProposalModal
        isOpen={isProposalModalOpen}
        onClose={() => setIsProposalModalOpen(false)}
        initialLead={proposalLead}
        token={token}
        onMarkProposalSent={async (leadId) => {
          await handleStatusChange(leadId, 'proposal');
          setIsProposalModalOpen(false);
        }}
      />
    </div>
  );
}
