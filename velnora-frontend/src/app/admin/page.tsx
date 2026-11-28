'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Rocket, Briefcase, Users,
  CheckCircle2, AlertCircle, Edit2, Loader2,
  MessageSquare, RefreshCw, BarChart2, Filter,
  ArrowUpRight, CircleDot, Zap, Plus, Trash2, Mail, Sparkles, X, Check,
  Clock, AlertTriangle, Info, Archive, Eye, EyeOff, FolderOpen, Target, Send, CalendarDays
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { authApi, creativeRequestApi, pricingApi, crmApi, type CreativeRequest, type User, type PricingItem, type Lead } from '@/lib/api';
import AssignmentWorkflow from '@/components/AssignmentWorkflow';
import StaffStructure from '@/components/StaffStructure';
import CreativeRequestsList from '@/components/CreativeRequestsList';
import CreativeAssetLibrary from '@/components/CreativeAssetLibrary';
import PricingTab from '@/components/PricingTab';
import DepartmentsTab from '@/components/DepartmentsTab';
import LeadsTab from '@/components/LeadsTab';
import TeamTab from '@/components/TeamTab';
import SocialCaptionGenerator from '@/components/SocialCaptionGenerator';
import BlogTab from '@/components/BlogTab';
import PortalShell, { PortalDialog, PortalMetric, PortalPageHeading, type PortalSection } from '@/components/PortalShell';
import { workspaceForRole } from '@/lib/workspace';
import AIProposalModal from '@/components/AIProposalModal';
import PortfolioTab from '@/components/PortfolioTab';
import WebsiteProfilesTab from '@/components/WebsiteProfilesTab';


type AdminSection = 'overview' | 'requests' | 'assets' | 'pricing' | 'leads' | 'team' | 'social' | 'blog' | 'portfolio' | 'profiles' | 'structure' | 'workflow';
const adminSections: readonly PortalSection<AdminSection>[] = [
  { id: 'overview', label: 'Overview', icon: BarChart2, group: 'Operations', description: 'Manage projects, assignments, and incoming creative work.' },
  { id: 'requests', label: 'Creative briefs', icon: Briefcase, group: 'Operations', description: 'Review incoming briefs and assign creative work.' },
  { id: 'workflow', label: 'Assignment workflow', icon: Target, group: 'Operations', description: 'Route briefs through client contact, design, development, review, and delivery.' },
  { id: 'structure', label: 'Staff hierarchy', icon: Users, group: 'Agency', description: 'Manage your team and its reporting lines.' },
  { id: 'assets', label: 'Asset library', icon: FolderOpen, group: 'Operations', description: 'Review and organize deliverables across client projects.' },
  { id: 'team', label: 'Team & clients', icon: Users, group: 'Agency', description: 'Browse staff and client accounts. Manage team access in HR.' },
  { id: 'pricing', label: 'Services & pricing', icon: Zap, group: 'Agency', description: 'Manage service offerings and pricing.' },
  { id: 'leads', label: 'Leads', icon: Target, group: 'Agency', description: 'Review inquiries and follow up with prospects.' },
  { id: 'portfolio', label: 'Case studies', icon: Archive, group: 'Publishing', description: 'Manage the case studies featured on the VELNORA site.' },
  { id: 'profiles', label: 'Profiles & testimonials', icon: Users, group: 'Publishing', description: 'Manage public team profiles and client feedback approved for publication.' },
  { id: 'blog', label: 'Articles', icon: MessageSquare, group: 'Publishing', description: 'Create and update articles for the VELNORA site.' },
  { id: 'social', label: 'Social & AI', icon: Send, group: 'Publishing', description: 'Draft social captions and manage saved copy.' },
];

interface ProjectRecord {
  id: number;
  name: string;
  phase: string;
  status: string;
  client_id: number | null;
  budget: string;
  requirements: string;
  delivery_date: string | null;
  assigned_to: number | null;
  verification_phase: number;
  is_test?: boolean;
  created_at?: string;
  updated_at?: string;
  updated_by?: string;
}

interface AdminStats {
  totalProjects: number;
  activeProjects: number;
  pendingRequests: number;
  totalClients: number;
}

const PHASE_LABELS: Record<number, { label: string; color: string; bg: string }> = {
  1: { label: 'Intake & Requirements', color: 'text-blue-400',  bg: 'bg-blue-500/20 border-blue-500/30' },
  2: { label: 'Audit & Assignment',    color: 'text-amber-400', bg: 'bg-amber-500/20 border-amber-500/30' },
  3: { label: 'Execution & Delivery',  color: 'text-green-400', bg: 'bg-green-500/20 border-green-500/30' },
};

// Solid, Opaque High-Contrast Status Badges (non-glassed for instant legibility)
const STATUS_COLORS: Record<string, string> = {
  pending:        'bg-gray-500/25 text-gray-200 border-gray-400/40',
  assigned:       'bg-emerald-500/25 text-emerald-300 border-emerald-500/40',
  active:         'bg-emerald-500/25 text-emerald-300 border-emerald-500/40',
  working:        'bg-amber-500/25 text-amber-300 border-amber-500/40',
  review:         'bg-amber-500/25 text-amber-300 border-amber-500/40',
  needs_revision: 'bg-amber-500/25 text-amber-300 border-amber-500/40',
  completed:      'bg-emerald-500/25 text-emerald-300 border-emerald-500/40',
  approved:       'bg-emerald-500/25 text-emerald-300 border-emerald-500/40',
  rejected:       'bg-rose-500/25 text-rose-300 border-rose-500/40',
  blocked:        'bg-rose-500/25 text-rose-300 border-rose-500/40',
  overdue:        'bg-rose-500/25 text-rose-300 border-rose-500/40',
  inactive:       'bg-gray-500/25 text-gray-300 border-gray-500/40',
};

// Top Stat Card with subtle glass body, reduced saturation (115%), 0.08 border & colored left-edge accent bar
function StatCard({ icon: Icon, label, value, sub, iconClass, onClick, accentClass }: {
  icon: any; label: string; value: string | number; sub?: string; iconClass: string; onClick?: () => void; accentClass: string;
}) {
  return (
    <div
      onClick={onClick}
      className={
        'portal-surface p-5 hover:bg-[rgba(255,255,255,0.07)] hover:border-white/15 hover:-translate-y-0.5 transition-all duration-200 group relative overflow-hidden border-l-4 ' +
        accentClass +
        (onClick ? ' cursor-pointer hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)]' : '')
      }
      style={{
        WebkitBackdropFilter: 'blur(16px) saturate(115%)',
        backdropFilter: 'blur(16px) saturate(115%)',
      }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={'w-9 h-9 rounded-xl flex items-center justify-center ' + iconClass}>
          <Icon className="w-4 h-4" />
        </div>
        <ArrowUpRight className="w-4 h-4 text-gray-400 opacity-60 group-hover:opacity-100 group-hover:text-white transition-all transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
      <div className="text-2xl font-black text-white mb-0.5 tracking-tight">{value}</div>
      <div className="text-[10px] font-extrabold uppercase tracking-widest text-purple-300">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </div>
  );
}

function PriorityDot({ priority }: { priority: string }) {
  const map: Record<string, string> = {
    urgent: 'bg-rose-500', high: 'bg-amber-400', medium: 'bg-yellow-400', low: 'bg-gray-400',
  };
  return <span className={'inline-block w-2 h-2 rounded-full mr-1.5 ' + (map[priority] || 'bg-gray-400')} />;
}

export default function AdminPage() {
  const [user, setUser]           = useState<User | null>(null);
  const [projects, setProjects]   = useState<ProjectRecord[]>([]);
  const [employees, setEmployees] = useState<User[]>([]);
  const [clients, setClients]     = useState<User[]>([]);
  const [requests, setRequests]   = useState<CreativeRequest[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectRecord | null>(null);
  const [loading, setLoading]     = useState(true);
  const [token, setToken]         = useState<string | null>(null);
  const [catalogView, setCatalogView] = useState<'departments' | 'packages'>('departments');
  const [stats, setStats]         = useState<AdminStats>({
    totalProjects: 0, activeProjects: 0, pendingRequests: 0, totalClients: 0,
  });
  const [activeTab, setActiveTab] = useState<AdminSection>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [refreshTrigger, setRefreshTrigger]   = useState(0);
  const [editingAssignee, setEditingAssignee] = useState('');
  const [editingPhase, setEditingPhase]       = useState(1);
  const [updatingProj, setUpdatingProj]       = useState(false);
  const [saveSuccess, setSaveSuccess]         = useState(false);
  const [filterPhase, setFilterPhase]         = useState<string>('all');
  const [filterStatus, setFilterStatus]       = useState<string>('all');
  const [searchQuery, setSearchQuery]         = useState('');
  const [hideTestEntries, setHideTestEntries] = useState(true);

  // New Project Intake Modal State
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName]           = useState('');
  const [newProjectClient, setNewProjectClient]       = useState('');
  const [newProjectBudget, setNewProjectBudget]       = useState('Not yet determined');
  const [newProjectDelivery, setNewProjectDelivery]   = useState('Not yet determined');
  const [newProjectReqs, setNewProjectReqs]           = useState('');
  const [creatingProject, setCreatingProject]         = useState(false);
  const [standaloneProposalOpen, setStandaloneProposalOpen] = useState(false);

  const router = useRouter();

  const loadAdminData = useCallback(async (authToken: string) => {
    try {
      const me = await authApi.me(authToken);
      if (me.role !== 'admin') { router.replace(workspaceForRole(me.role)); return; }
      setUser(me);

      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const headers = { Authorization: 'Bearer ' + authToken };

      const [projRes, usersRes, reqRes] = await Promise.all([
        fetch(API_BASE + '/projects', { headers, cache: 'no-store' }),
        fetch(API_BASE + '/users',    { headers, cache: 'no-store' }),
        creativeRequestApi.list(authToken, { limit: 50 }),
      ]);

      let allProjects: ProjectRecord[] = [];
      let allUsers: User[] = [];

      if (projRes.ok) {
        allProjects = (await projRes.json()) || [];
        setProjects(allProjects);
        if (allProjects.length > 0) {
          setSelectedProject(allProjects[0]);
          setEditingAssignee(allProjects[0].assigned_to ? String(allProjects[0].assigned_to) : '');
          setEditingPhase(allProjects[0].verification_phase || 1);
        }
      }

      if (usersRes.ok) {
        allUsers = (await usersRes.json()) || [];
        setEmployees(allUsers.filter((u: any) => u.role === 'employee' || u.role === 'team' || u.role === 'admin'));
        setClients(allUsers.filter((u: any) => u.role === 'client'));
      }

      const allRequests = reqRes.requests || [];
      setRequests(allRequests);
      setStats({
        totalProjects:   allProjects.length,
        activeProjects:  allProjects.filter(p => p.status === 'active').length,
        pendingRequests: allRequests.filter(r => r.status === 'pending').length,
        totalClients:    allUsers.filter((u: any) => u.role === 'client').length,
      });
    } catch {
      localStorage.removeItem('velnora_token');
      setToken(null);
      setUser(null);
      router.push('/login');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const syncTheme = () => {
      const saved = localStorage.getItem('velnora_theme') as 'dark' | 'light' | null;
      const isLight = saved === 'light' || document.documentElement.classList.contains('light-theme') || document.body.classList.contains('light-theme');
      if (isLight) {
        document.documentElement.classList.add('light-theme');
        document.body.classList.add('light-theme');
      } else {
        document.documentElement.classList.remove('light-theme');
        document.body.classList.remove('light-theme');
      }
    };

    syncTheme();
    window.addEventListener('velnora_theme_changed', syncTheme);
    return () => window.removeEventListener('velnora_theme_changed', syncTheme);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('velnora_token');
    if (!stored) { router.push('/login'); return; }
    setToken(stored);
    loadAdminData(stored);
  }, [loadAdminData]);

  useEffect(() => {
    if (!token || activeTab !== 'overview') return;

    const controller = new AbortController();
    const intervalMs = 3 * 60 * 1000;
    let pending = false;

    const timer = window.setInterval(async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
        const response = await fetch(apiBase + '/admin/overview', {
          headers: { Authorization: 'Bearer ' + token },
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) return;

        const snapshot: {
          projects: ProjectRecord[] | null;
          requests: CreativeRequest[] | null;
        } = await response.json();
        if (controller.signal.aborted) return;

        const freshProjects = snapshot.projects ?? [];
        const freshRequests = snapshot.requests ?? [];
        setProjects(freshProjects);
        setRequests(freshRequests);
        setSelectedProject(previous => previous
          ? freshProjects.find(project => project.id === previous.id) ?? null
          : null);
        setStats(previous => ({
          ...previous,
          totalProjects: freshProjects.length,
          activeProjects: freshProjects.filter(project => project.status === 'active').length,
          pendingRequests: freshRequests.filter(request => request.status === 'pending').length,
        }));
      } catch {
        // Keep the last snapshot if the background refresh fails.
      } finally {
        pending = false;
      }
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, [activeTab, token]);

  const handleRefresh = async () => {
    if (!token) return;
    setRefreshing(true);
    await loadAdminData(token);
    setRefreshTrigger(t => t + 1);
    setRefreshing(false);
  };

  const isTestProject = (p: ProjectRecord): boolean => {
    if (p.is_test) return true;
    const lower = (p.name || '').toLowerCase();
    return lower.includes('test') || lower.includes('demo') || lower.includes('hello');
  };

  const isStalledCampaign = (p: ProjectRecord): boolean => {
    const isUnassigned = !p.assigned_to;
    const isMissingBudgetOrDeliveryPastPhase1 = p.verification_phase > 1 && (
      !p.budget || p.budget === 'N/A' || p.budget === 'Not specified' || p.budget === 'Not yet determined' ||
      !p.delivery_date || p.delivery_date === 'TBD' || p.delivery_date === 'Not yet determined'
    );
    const isMissingBudget = !p.budget || p.budget === 'N/A' || p.budget === 'Not specified';
    return Boolean(isUnassigned || isMissingBudgetOrDeliveryPastPhase1 || (isUnassigned && isMissingBudget));
  };

  const getStalledReasons = (p: ProjectRecord): string[] => {
    const reasons: string[] = [];
    if (!p.assigned_to) {
      reasons.push('Unassigned Employee — No team member assigned to manage this campaign phase.');
    }
    if (!p.client_id || p.client_id === 0) {
      reasons.push('Unlinked Client — Project is not linked to an onboarded client account.');
    }
    if (p.verification_phase > 1 && (!p.delivery_date || p.delivery_date === 'TBD' || p.delivery_date === 'Not yet determined')) {
      reasons.push('Missing Target Delivery Date — Execution phase active but delivery date is not set.');
    }
    if (!p.budget || p.budget === 'N/A' || p.budget === 'Not specified' || p.budget === 'Not yet determined') {
      reasons.push('Undetermined Budget — Campaign budget scope has not been confirmed.');
    }
    const pendingReqs = requests.filter(r => r.project_id === p.id && (r.status === 'pending' || r.status === 'needs_revision'));
    if (pendingReqs.length > 0) {
      reasons.push(`${pendingReqs.length} Pending Brief(s) — Design brief(s) require action or review.`);
    }
    if (reasons.length === 0) {
      reasons.push('General Attention Required — Review campaign settings & milestone assignments.');
    }
    return reasons;
  };

  const handleDeleteProject = async (projId: number, projName: string) => {
    if (!confirm(`Are you sure you want to delete/archive "${projName}"?`)) return;
    if (!token) return;
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const res = await fetch(`${API_BASE}/projects/${projId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setProjects(prev => {
          const next = prev.filter(p => p.id !== projId);
          if (selectedProject?.id === projId) {
            setSelectedProject(next.length > 0 ? next[0] : null);
          }
          return next;
        });
      }
    } catch (err) {
      console.error('Delete project failed:', err);
    }
  };

  const handleCreateProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim() || !token) return;
    setCreatingProject(true);
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const payload = {
        name: newProjectName,
        client_id: newProjectClient ? parseInt(newProjectClient, 10) : null,
        budget: newProjectBudget || 'Not yet determined',
        requirements: newProjectReqs || 'Not yet specified',
        delivery_date: (newProjectDelivery && newProjectDelivery !== 'Not yet determined') ? new Date(newProjectDelivery).toISOString() : null
      };

      const res = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setShowNewProjectModal(false);
        setNewProjectName('');
        setNewProjectClient('');
        setNewProjectBudget('Not yet determined');
        setNewProjectDelivery('Not yet determined');
        setNewProjectReqs('');
        await loadAdminData(token);
      }
    } catch (err) {
      console.error('Create project failed:', err);
    } finally {
      setCreatingProject(false);
    }
  };

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !token) return;
    setUpdatingProj(true);
    const updatedAssignedTo = editingAssignee ? parseInt(editingAssignee, 10) : null;
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const res = await fetch(API_BASE + '/projects/' + selectedProject.id, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({
          assigned_to:        updatedAssignedTo,
          verification_phase: editingPhase,
        }),
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);

        const updatedProj: ProjectRecord = {
          ...selectedProject,
          assigned_to: updatedAssignedTo,
          verification_phase: editingPhase,
          updated_at: new Date().toISOString(),
          updated_by: user?.name || 'Admin',
        };
        setSelectedProject(updatedProj);
        setProjects(prev => prev.map(p => p.id === updatedProj.id ? updatedProj : p));
      }
    } catch { /* silent */ } finally { setUpdatingProj(false); }
  };

  const handleLogout = () => { localStorage.removeItem('velnora_token'); router.push('/login'); };

  const filteredProjects = projects
    .filter(p => {
      if (hideTestEntries && isTestProject(p)) return false;
      const matchPhase  = filterPhase === 'all'  || String(p.verification_phase) === filterPhase;
      const matchStatus = filterStatus === 'all' || p.status === filterStatus;
      const matchSearch = !searchQuery             || p.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchPhase && matchStatus && matchSearch;
    })
    .sort((a, b) => {
      const aStalled = isStalledCampaign(a) ? 1 : 0;
      const bStalled = isStalledCampaign(b) ? 1 : 0;
      return bStalled - aStalled;
    });

  const projectClient    = selectedProject ? clients.find(c => c.id === selectedProject.client_id)       : null;
  const assignedEmployee = selectedProject?.assigned_to ? employees.find(e => e.id === selectedProject.assigned_to) : null;

  if (loading) {
    return (
      <div className="portal-loading" role="status">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand-mist/30 border-t-brand-turquoise rounded-full animate-spin" />
          <p className="text-gray-400 font-semibold animate-pulse text-sm">Loading agency projects…</p>
        </div>
      </div>
    );
  }

  const section = adminSections.find((item) => item.id === activeTab) ?? adminSections[0];

  return (
    <PortalShell label="Admin console" sections={adminSections} active={activeTab}
      workspaceLink={{ href: '/hr', label: 'HR workspace', icon: CalendarDays }} onSelect={(section) => {
        setActiveTab(section);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }} userName={user?.name} onSignOut={handleLogout} actions={
      <button type="button" className="portal-icon-button" onClick={handleRefresh} disabled={refreshing} aria-label="Refresh data" title="Refresh data">
        <RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
      </button>
    }>
      <main id="portal-main" className="portal-content" tabIndex={-1}>
        <PortalPageHeading title={activeTab === 'overview' ? 'Agency overview' : section.label} description={section.description}>
          {activeTab === 'overview' && (
            <>
              <button type="button" className="portal-secondary" onClick={() => setStandaloneProposalOpen(true)}>
                <Sparkles size={16} aria-hidden="true" /> AI proposal
              </button>
              <button type="button" className="portal-primary" onClick={() => setShowNewProjectModal(true)}>
                <Plus size={17} aria-hidden="true" /> New project
              </button>
            </>
          )}
        </PortalPageHeading>

        {/* ─── OVERVIEW TAB ─── */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="portal-metrics" aria-label="Agency metrics">
              {[
                { label: 'Total projects', value: stats.totalProjects, icon: Briefcase, action: () => { setFilterPhase('all'); setFilterStatus('all'); setSearchQuery(''); } },
                { label: 'Active projects', value: stats.activeProjects, icon: Zap, action: () => setFilterStatus('active') },
                { label: 'Pending briefs', value: stats.pendingRequests, icon: MessageSquare, action: () => setActiveTab('requests') },
                { label: 'Clients', value: stats.totalClients, icon: Users, action: () => setActiveTab('team') },
              ].map(({ label, value, icon, action }) => (
                <PortalMetric key={label} label={label} value={value} icon={icon} onClick={action} />
              ))}
            </div>

            <div className="portal-operations-grid">
              {/* ── Left sidebar ── */}
              <div className="flex flex-col gap-6">
                {/* Filter & Test Toggle Glass Panel (0.08 border, 115% saturate) */}
              <div className="portal-surface portal-project-filters p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="portal-panel-label text-sm font-bold flex items-center gap-2">
                    <Filter className="w-3.5 h-3.5" aria-hidden="true" /> Filter campaigns
                  </h2>
                </div>

                {/* Subtly Glassed Search Input */}
                <input
                  type="text"
                  aria-label="Search projects"
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="portal-field"
                />

                {/* Subtly Glassed Filter Dropdowns */}
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Filter project phase"
                    value={filterPhase}
                    onChange={e => setFilterPhase(e.target.value)}
                    className="portal-field"
                  >
                    <option value="all" className="bg-[#0e0725] text-white">All Phases</option>
                    <option value="1" className="bg-[#0e0725] text-white">Phase 1</option>
                    <option value="2" className="bg-[#0e0725] text-white">Phase 2</option>
                    <option value="3" className="bg-[#0e0725] text-white">Phase 3</option>
                  </select>
                  <select
                    aria-label="Filter project status"
                    value={filterStatus}
                    onChange={e => setFilterStatus(e.target.value)}
                    className="portal-field"
                  >
                    <option value="all" className="bg-[#0e0725] text-white">All Status</option>
                    <option value="active" className="bg-[#0e0725] text-white">Active</option>
                    <option value="completed" className="bg-[#0e0725] text-white">Completed</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between">
                  <label className="text-xs text-gray-200 font-medium flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hideTestEntries}
                      onChange={e => setHideTestEntries(e.target.checked)}
                      className="rounded bg-black/40 border-white/20 text-purple-600 focus:ring-purple-500"
                    />
                    Hide test/demo entries
                  </label>
                  <span className="text-[10px] text-gray-400 font-mono">
                    {projects.filter(isTestProject).length} hidden
                  </span>
                </div>
              </div>

              {/* Sidebar Glass Project List (0.08 border, low glare) */}
              <div
                className="portal-surface overflow-hidden flex flex-col p-4"
                style={{
                  WebkitBackdropFilter: 'blur(16px) saturate(115%)',
                  backdropFilter: 'blur(16px) saturate(115%)',
                }}
              >
                <div className="px-2 pb-3 mb-2 border-b border-white/[0.08] flex items-center justify-between shrink-0">
                  <h2 className="portal-panel-label text-sm font-bold flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5" aria-hidden="true" /> Client projects
                  </h2>
                  <span className="text-[10px] font-bold text-gray-200 bg-white/10 px-2 py-0.5 rounded-full">
                    {filteredProjects.length}
                  </span>
                </div>

                <div className="portal-list-scroll space-y-3 custom-scrollbar" data-lenis-prevent tabIndex={0} role="region" aria-label="Client projects list">
                  {filteredProjects.length === 0 ? (
                    <div className="p-6 text-center text-gray-400 text-xs font-medium">No matching projects</div>
                  ) : filteredProjects.map((p, idx) => {
                    const phase = PHASE_LABELS[p.verification_phase] || PHASE_LABELS[1];
                    const isSelected = selectedProject?.id === p.id;
                    const clientUser = clients.find(c => c.id === p.client_id);
                    const isStalled = isStalledCampaign(p);

                    return (
                      <div
                        key={`proj-${p.id ?? idx}-${idx}`}
                        className="portal-project-row"
                        data-selected={isSelected}
                      >
                        <div className="portal-project-row-title">
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-sm leading-tight">
                              <button type="button" className="portal-project-row-button" aria-pressed={isSelected} onClick={() => {
                                setSelectedProject(p);
                                setEditingAssignee(p.assigned_to ? String(p.assigned_to) : '');
                                setEditingPhase(p.verification_phase || 1);
                              }}>{p.name}</button>
                            </h3>
                            {clientUser && (
                              <p className="portal-project-row-client">
                                {clientUser.name} {clientUser.client_code ? `(${clientUser.client_code})` : ''}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(p.id, p.name)}
                            className="portal-project-row-delete p-1.5 rounded-lg"
                            aria-label={`Delete or archive ${p.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <span className={'inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold border ' + phase.bg + ' ' + phase.color}>
                            <CircleDot className="w-2.5 h-2.5 mr-1" />P{p.verification_phase}
                          </span>
                          {/* Solid High-Contrast Status Pill */}
                          <span className={
                            'px-2 py-0.5 rounded-full text-[9px] font-extrabold border uppercase tracking-wider ' +
                            (STATUS_COLORS[p.status] || STATUS_COLORS['pending'])
                          }>
                            {p.status}
                          </span>
                          {isStalled && <span className="portal-project-warning"><AlertTriangle size={12} aria-hidden="true" /> Needs attention</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ── Right: Selected Project Detail View ── */}
            {selectedProject ? (
              <div className="space-y-6 min-w-0">
                {/* Project Header Card (0.08 border, 115% saturate) */}
                <div
                  className="portal-surface p-5"
                  style={{
                    WebkitBackdropFilter: 'blur(16px) saturate(115%)',
                    backdropFilter: 'blur(16px) saturate(115%)',
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                    <div>
                      <p className="portal-panel-label text-[11px] font-bold mb-1">Selected project</p>
                      <h2 className="portal-project-title">{selectedProject.name}</h2>
                      
                      {/* Activity Log / Traceability Line */}
                      <div className="text-xs text-gray-300 font-mono mt-1.5 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-purple-400" />
                        <span>
                          {selectedProject.updated_by ? 'Updated by ' + selectedProject.updated_by + ' on ' : selectedProject.updated_at ? 'Updated ' : 'Created '}
                          {selectedProject.updated_at
                            ? new Date(selectedProject.updated_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                            : selectedProject.created_at
                            ? new Date(selectedProject.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                            : 'Recently'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(() => {
                        const ph = PHASE_LABELS[selectedProject.verification_phase] || PHASE_LABELS[1];
                        return (
                          <span className={'px-3 py-1 rounded-full text-xs font-bold border ' + ph.bg + ' ' + ph.color}>
                            {ph.label}
                          </span>
                        );
                      })()}
                      {/* Solid High Contrast Status Pill */}
                      <span className={
                        'px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ' +
                        (STATUS_COLORS[selectedProject.status] || STATUS_COLORS['pending'])
                      }>
                        {selectedProject.status}
                      </span>
                    </div>
                  </div>

                  {isStalledCampaign(selectedProject) && (
                    <details className="portal-project-attention">
                      <summary><AlertTriangle size={15} aria-hidden="true" /> Needs attention</summary>
                      <ul>{getStalledReasons(selectedProject).map((reason, index) => <li key={index}>{reason}</li>)}</ul>
                    </details>
                  )}

                  {/* 4 Sub-cards with Low Glare Glass */}
                  <div className="portal-project-facts">
                    {[
                      {
                        label: 'Client',
                        value: projectClient ? `${projectClient.name} (${projectClient.client_code || 'A000'})` : 'Unlinked',
                        sub: projectClient?.email || '—',
                        isUnset: false
                      },
                      {
                        label: 'Assigned To',
                        value: assignedEmployee?.name || 'Unassigned',
                        sub: assignedEmployee?.role || '—',
                        isUnset: !assignedEmployee
                      },
                      {
                        label: 'Budget',
                        value: selectedProject.budget || 'Not yet determined',
                        sub: undefined,
                        isUnset: !selectedProject.budget || selectedProject.budget === 'Not yet determined' || selectedProject.budget === 'N/A'
                      },
                      {
                        label: 'Delivery',
                        value: selectedProject.delivery_date && selectedProject.delivery_date !== 'TBD' && selectedProject.delivery_date !== 'Not yet determined'
                          ? new Date(selectedProject.delivery_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                          : 'Not yet determined',
                        sub: (() => {
                          if (selectedProject.delivery_date && selectedProject.delivery_date !== 'TBD' && selectedProject.delivery_date !== 'Not yet determined') {
                            return 'Set by Agency';
                          }
                          const reqTimeline = selectedProject.requirements ? selectedProject.requirements.match(/Launch Timeline:\s*([^\n]+)/i)?.[1]?.trim() : null;
                          return reqTimeline ? `Client Preference: ${reqTimeline}` : 'Pending Agency Schedule';
                        })(),
                        isUnset: !selectedProject.delivery_date || selectedProject.delivery_date === 'TBD' || selectedProject.delivery_date === 'Not yet determined'
                      },
                    ].map(item => (
                      <div
                        key={item.label}
                        className="p-4 rounded-[14px] bg-[rgba(255,255,255,0.04)] border border-white/[0.07] shadow-[0_2px_10px_rgba(0,0,0,0.2)]"
                        style={{
                          WebkitBackdropFilter: 'blur(12px) saturate(110%)',
                          backdropFilter: 'blur(12px) saturate(110%)',
                        }}
                      >
                        <p className="portal-panel-label text-[11px] font-bold mb-1">{item.label}</p>
                        <p className={`text-sm ${item.isUnset ? 'text-amber-400 font-bold flex items-center gap-1.5' : 'text-white font-bold'}`}>
                          {item.isUnset && <AlertTriangle className="w-3.5 h-3.5 text-amber-400 inline shrink-0" />}
                          {item.value}
                        </p>
                        {item.sub && <p className="text-xs text-gray-400 capitalize mt-0.5">{item.sub}</p>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <section className="portal-tab-panel portal-surface">
                    <h3 className="portal-subheading mb-3">Client requirements</h3>
                    <div className="portal-inset whitespace-pre-wrap [overflow-wrap:anywhere]">
                      {selectedProject.requirements || 'No details provided.'}
                    </div>
                  </section>

                  <section className="portal-tab-panel portal-surface">
                    <h3 className="portal-subheading">Assignment &amp; phase</h3>
                    <form onSubmit={handleUpdateProject} className="portal-form">
                      <label htmlFor="assigned-team-member">
                        Assigned team member
                        <select id="assigned-team-member" value={editingAssignee} onChange={(event) => setEditingAssignee(event.target.value)}>
                          <option value="">Unassigned</option>
                          {employees.map((employee, index) => (
                            <option key={`employee-${employee.id}-${index}`} value={employee.id}>{employee.name} ({employee.role})</option>
                          ))}
                        </select>
                      </label>
                      <label htmlFor="verification-phase">
                        Verification phase
                        <select id="verification-phase" value={editingPhase} onChange={(event) => setEditingPhase(Number(event.target.value))}>
                          <option value={1}>Phase 1 — Intake &amp; requirements</option>
                          <option value={2}>Phase 2 — Senior review &amp; audit</option>
                          <option value={3}>Phase 3 — Execution &amp; delivery</option>
                        </select>
                      </label>
                      <button type="submit" className="portal-primary justify-self-start" disabled={updatingProj}>
                        {updatingProj && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                        {saveSuccess && <CheckCircle2 size={16} aria-hidden="true" />}
                        {updatingProj ? 'Saving…' : saveSuccess ? 'Saved' : 'Save assignment'}
                      </button>
                    </form>
                  </section>
                </div>

                <div className="portal-tab-panel portal-surface">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-purple-300 flex items-center gap-2">
                      <MessageSquare className="w-3.5 h-3.5 text-purple-400" /> Design Briefs for This Project
                    </h3>
                    <span className="text-[10px] font-bold text-gray-200 bg-white/10 px-2 py-0.5 rounded-full">
                      {requests.filter(r => r.project_id === selectedProject.id).length}
                    </span>
                  </div>

                  {/* Persistent Status Key Bar */}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-200 bg-[rgba(0,0,0,0.3)] p-3 rounded-xl border border-white/[0.08] mb-4">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-purple-400" /> Status Key:
                    </span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Active / Approved</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> In Review / Working / Needs Revision</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Blocked / Rejected / Overdue</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-gray-400" /> Pending / Unassigned</span>
                  </div>

                  {requests.filter(r => r.project_id === selectedProject.id).length === 0 ? (
                    <div className="text-center py-8 text-gray-400 text-xs font-medium">No design briefs for this project yet.</div>
                  ) : (
                    <div className="space-y-3">
                      {requests.filter(r => r.project_id === selectedProject.id).map(req => (
                        <div
                          key={req.id}
                          className="flex items-center gap-3 p-3.5 rounded-xl bg-[rgba(255,255,255,0.03)] border border-white/[0.06] hover:border-white/15 transition-all shadow-sm"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1 mb-0.5">
                              <PriorityDot priority={req.priority} />
                              <span className="text-xs font-bold text-white truncate">{req.title}</span>
                            </div>
                            <p className="text-[10px] text-gray-300 font-extrabold uppercase tracking-wider">{req.service_type}</p>
                          </div>
                          <div className="shrink-0 flex items-center gap-2">
                            <div className="flex items-center gap-1.5">
                              <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400"
                                  style={{ width: (req.progress || 0) + '%' }}
                                />
                              </div>
                              <span className="text-[10px] text-gray-300 font-mono w-7 font-bold">{req.progress || 0}%</span>
                            </div>

                            {/* Solid High-Contrast Badge */}
                            <span className={
                              'px-2.5 py-0.5 rounded-full text-[9px] font-extrabold border uppercase tracking-wider ' +
                              (STATUS_COLORS[req.status] || STATUS_COLORS['pending'])
                            }>
                              {req.status === 'needs_revision' ? 'revision' : req.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div
                className="p-12 rounded-[16px] border border-dashed border-purple-500/20 bg-[rgba(255,255,255,0.03)] text-center flex flex-col items-center justify-center gap-4 min-h-[400px]"
                style={{
                  WebkitBackdropFilter: 'blur(16px)',
                  backdropFilter: 'blur(16px)',
                }}
              >
                <Briefcase className="w-12 h-12 text-purple-400/50" />
                <p className="text-gray-300 text-sm font-medium">Select a project from the sidebar to manage it</p>
              </div>
            )}
          </div>
        </div>
        )}

        {/* ─── REQUESTS TAB ─── */}
        {activeTab === 'requests' && token && user && (
          <CreativeRequestsList
            token={token}
            user={user}
            refreshTrigger={refreshTrigger}
            onRefresh={() => setRefreshTrigger(t => t + 1)}
          />
        )}

        {/* ─── ASSETS TAB ─── */}
        {activeTab === 'assets' && token && user && (
          <CreativeAssetLibrary token={token} user={user} projects={projects} />
        )}

        {/* ─── SERVICES & PRICING TAB ─── */}
        {activeTab === 'pricing' && token && (
          <div className="portal-tab-panel portal-surface">
            <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Service catalogue">
              <button type="button" className="portal-filter-chip" aria-pressed={catalogView === 'departments'} onClick={() => setCatalogView('departments')}>Core departments</button>
              <button type="button" className="portal-filter-chip" aria-pressed={catalogView === 'packages'} onClick={() => setCatalogView('packages')}>Packages &amp; pricing</button>
            </div>
            {catalogView === 'departments' ? <DepartmentsTab token={token} /> : <PricingTab token={token} />}
          </div>
        )}

        {/* ─── INQUIRIES & LEADS TAB ─── */}
        {activeTab === 'leads' && token && (
          <div className="portal-tab-panel portal-surface">
            <LeadsTab token={token} onRefreshParent={() => handleRefresh()} />
          </div>
        )}

        {/* ─── TEAM MEMBERS TAB ─── */}
        {activeTab === 'team' && token && (
          <div className="portal-tab-panel portal-surface">
            <TeamTab token={token} />
          </div>
        )}

        {/* ─── SOCIAL CAPTIONS TAB ─── */}
        {activeTab === 'social' && token && (
          <div className="portal-tab-panel portal-surface">
            <SocialCaptionGenerator token={token} />
          </div>
        )}

        {/* ─── BLOG ARTICLES TAB ─── */}
        {activeTab === 'blog' && (
          <div className="portal-tab-panel portal-surface">
            <BlogTab token={token || ''} />
          </div>
        )}

        {/* ─── PORTFOLIO / CASE STUDIES TAB ─── */}
        {activeTab === 'portfolio' && (
          <PortfolioTab token={token || ''} />
        )}
        {activeTab === 'structure' && token && <StaffStructure token={token} />}
        {activeTab === 'workflow' && token && user && <AssignmentWorkflow token={token} user={user} projects={projects} />}
        {activeTab === 'profiles' && token && <WebsiteProfilesTab token={token} />}

      </main>

      {showNewProjectModal && (
        <PortalDialog title="New project" description="Create a campaign and optionally link it to a client." onDismiss={() => setShowNewProjectModal(false)}>
          <form onSubmit={handleCreateProjectSubmit} className="portal-form">
            <label htmlFor="project-name">
              Project name
              <input id="project-name" type="text" required autoFocus placeholder="e.g. Q3 growth campaign" value={newProjectName} onChange={(event) => setNewProjectName(event.target.value)} />
            </label>
            <label htmlFor="project-client">
              Client account
              <select id="project-client" value={newProjectClient} onChange={(event) => setNewProjectClient(event.target.value)}>
                <option value="">Assign later</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>{client.name} ({client.email})</option>
                ))}
              </select>
            </label>
            <div className="portal-form-row">
              <label htmlFor="project-budget">
                Budget
                <select id="project-budget" value={newProjectBudget} onChange={(event) => setNewProjectBudget(event.target.value)}>
                  <option value="Not yet determined">Set later</option>
                  <option value="₹25,000 / mo">₹25,000 / mo (Starter)</option>
                  <option value="₹50,000 / mo">₹50,000 / mo (Growth)</option>
                  <option value="₹1,000,000 Custom">₹1,00,000 Custom (Enterprise)</option>
                </select>
              </label>
              <label htmlFor="project-delivery">
                Target delivery date
                <input id="project-delivery" type="date" value={newProjectDelivery === 'Not yet determined' ? '' : newProjectDelivery} onChange={(event) => setNewProjectDelivery(event.target.value || 'Not yet determined')} />
              </label>
            </div>
            <label htmlFor="project-brief">
              Campaign brief
              <textarea id="project-brief" rows={3} placeholder="Describe goals, channels, or key deliverables." value={newProjectReqs} onChange={(event) => setNewProjectReqs(event.target.value)} />
            </label>
            <div className="portal-dialog-actions">
              <button type="button" className="portal-secondary" onClick={() => setShowNewProjectModal(false)}>Cancel</button>
              <button type="submit" className="portal-primary" disabled={creatingProject}>
                {creatingProject && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                {creatingProject ? 'Creating project…' : 'Create project'}
              </button>
            </div>
          </form>
        </PortalDialog>
      )}
      {/* 1-Click AI Proposal & SOW Generator Standalone Modal */}
      <AIProposalModal
        isOpen={standaloneProposalOpen}
        onClose={() => setStandaloneProposalOpen(false)}
        token={token || undefined}
      />
    </PortalShell>
  );
}
