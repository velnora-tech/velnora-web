'use client';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Rocket, CheckCircle, Check, AlertCircle,
  Send, User, BarChart2, MessageSquare, 
  Activity, CheckSquare, Sparkles, DollarSign, Calendar, List,
  FolderOpen, CheckCircle2, Download, HardDrive, Plus, Bell,
  X, ArrowRight, Briefcase, Loader2, Trash2, Menu, Search, LifeBuoy
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { authApi, clientNotificationsApi, type ClientNotification, creativeRequestApi, listAllCreativeRequests, type CreativeRequest, pricingApi, projectApi, type PricingItem } from '@/lib/api';
import CreativeAssetLibrary from '@/components/CreativeAssetLibrary';
import CreativeRequestModal from '@/components/CreativeRequestModal';
import AssignmentWorkflow from '@/components/AssignmentWorkflow';
import ClientAssistant from '@/components/ClientAssistant';
import './client-mobile.css';
import { briefStatusLabels } from '@/components/CreativeRequestsList';
import ApplyServiceModal from '@/components/ApplyServiceModal';
import ServicePrice from '@/components/ServicePrice';
import PortalShell, { PortalDialog, PortalMetric, PortalPageHeading, type PortalSection } from '@/components/PortalShell';
import { workspaceForRole } from '@/lib/workspace';
import CreativeDiscussionHub from '@/components/CreativeDiscussionHub';
import ClientProfileSettings from '@/components/ClientProfileSettings';

type ClientSection = 'overview' | 'requests' | 'messages' | 'assets' | 'services' | 'activity' | 'tasks' | 'profile';
const clientSections: readonly PortalSection<ClientSection>[] = [
  { id: 'overview', label: 'Overview', icon: BarChart2, group: 'Workspace', description: 'Track your workspaces, creative briefs, and campaign deliverables.' },
  { id: 'requests', label: 'Creative briefs', icon: Briefcase, group: 'Workspace', description: 'Track brief progress, review designs, and discuss your work.' },
  { id: 'messages', label: 'Messages', icon: MessageSquare, group: 'Workspace', description: 'Discuss feedback and decisions with your agency team.' },
  { id: 'assets', label: 'Asset library', icon: FolderOpen, group: 'Workspace', description: 'Find shared files and download campaign deliverables.' },
  { id: 'services', label: 'Services', icon: Sparkles, group: 'Account', description: 'Explore agency services and request a scope of work.' },
  { id: 'tasks', label: 'Tasks & requests', icon: CheckSquare, group: 'Workspace', description: 'Share new requirements for the selected workspace.' },
  { id: 'profile', label: 'Profile & security', icon: User, group: 'Account', description: 'Manage your personal details and sign-in settings.' },
];

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);
  const [services, setServices] = useState<PricingItem[]>([]);
  const [pricingStatus, setPricingStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [pricingAttempt, setPricingAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [dashboardServiceFilter, setDashboardServiceFilter] = useState<'all' | 'single' | 'monthly'>('all');
  const [dashboardSearchQuery, setDashboardSearchQuery] = useState('');

  // Apply Modal state
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);
  const [showWorkspaceManager, setShowWorkspaceManager] = useState(false);
  const [showClientMenu, setShowClientMenu] = useState(false);
  const [briefSearch, setBriefSearch] = useState('');
  const [briefStatus, setBriefStatus] = useState('');
  const [workspaceBriefs, setWorkspaceBriefs] = useState<CreativeRequest[]>();
  const [progressLoadError, setProgressLoadError] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<PricingItem | null>(null);
  const [newBudget, setNewBudget] = useState('');
  const [newReqs, setNewReqs] = useState('');
  const [newDeliveryDate, setNewDeliveryDate] = useState('');
  const [submittingApply, setSubmittingApply] = useState(false);
  const [notifications, setNotifications] = useState<ClientNotification[]>([]);
  const [notificationError, setNotificationError] = useState('');
  const [markingNotifications, setMarkingNotifications] = useState(false);
  const notificationRefresh = useRef<(() => void) | null>(null);
  const readThrough = useRef(0);
  const unreadCount = notifications.filter(item => !item.read).length;
  const [showNotifications, setShowNotifications] = useState(false);

  // Create Workspace Modal state
  const [showCreateWorkspaceModal, setShowCreateWorkspaceModal] = useState(false);
  const [wsName, setWsName] = useState('');
  const [wsRequirements, setWsRequirements] = useState('');
  const [wsBudget, setWsBudget] = useState('');
  const [wsDeliveryDate, setWsDeliveryDate] = useState('');
  const [submittingWs, setSubmittingWs] = useState(false);

  // Custom Requirement form (Sidebar)
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketStatus, setTicketStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim() || !token) return;
    setSubmittingWs(true);
    try {
      const workspace = await projectApi.createWorkspace(token, {
        name: wsName.trim(),
        requirements: wsRequirements.trim() || 'Client Workspace',
        budget: wsBudget.trim() || 'Custom Scope',
        delivery_date: wsDeliveryDate ? new Date(wsDeliveryDate).toISOString() : null,
      });
      setProjects(previous => [workspace, ...previous]);
      setSelectedProject(workspace);
      setShowCreateWorkspaceModal(false);
      setWsName('');
      setWsRequirements('');
      setWsBudget('');
      setWsDeliveryDate('');
      void loadDashboard(token);
    } catch (err) {
      console.error(err);
      alert('Error creating workspace');
    } finally {
      setSubmittingWs(false);
    }
  };
  // Section Navigation & Tab View State
  const [activeTab, setActiveTab] = useState<ClientSection>('overview');

  useEffect(() => {
    if (activeTab !== 'services') return;
    const controller = new AbortController();
    setPricingStatus('loading');
    pricingApi.list(controller.signal).then((items) => {
      if (controller.signal.aborted) return;
      setServices(items);
      setPricingStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setPricingStatus('error');
    });
    return () => controller.abort();
  }, [activeTab, pricingAttempt, refreshTrigger]);

  const visibleServices = services.filter((item) => {
    const matchesCategory = dashboardServiceFilter === 'all' || item.category === dashboardServiceFilter;
    const search = dashboardSearchQuery.trim().toLowerCase();
    return matchesCategory && (item.name.toLowerCase().includes(search) || item.description.toLowerCase().includes(search));
  });

  useEffect(() => {
    if (!token || user?.role !== 'client') return;
    const controller = new AbortController();
    let pending = false;
    readThrough.current = 0;

    async function refreshNotifications() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const items = await clientNotificationsApi.list(token!, controller.signal);
        if (controller.signal.aborted) return;
        setNotifications(items.map(item => item.id <= readThrough.current ? { ...item, read: true } : item));
        setNotificationError('');
      } catch {
        if (!controller.signal.aborted) setNotificationError('Could not check for updates.');
      } finally {
        pending = false;
      }
    }

    const refresh = () => { void refreshNotifications(); };
    notificationRefresh.current = refresh;
    refresh();
    const interval = window.setInterval(refresh, 3 * 60 * 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
      notificationRefresh.current = null;
    };
  }, [token, user?.id, user?.role]);

  async function markNotificationsRead() {
    if (!token || !unreadCount || markingNotifications) return;
    const throughId = Math.max(...notifications.map(item => item.id));
    setMarkingNotifications(true);
    setNotificationError('');
    try {
      await clientNotificationsApi.markRead(token, throughId);
      readThrough.current = Math.max(readThrough.current, throughId);
      setNotifications(items => items.map(item => item.id <= throughId ? { ...item, read: true } : item));
    } catch {
      setNotificationError('Could not mark updates as read.');
    } finally {
      setMarkingNotifications(false);
    }
  }

  useEffect(() => {
    if (activeTab !== 'requests' || !token) return;
    const controller = new AbortController();
    void listAllCreativeRequests(token, controller.signal)
      .then(briefs => {
        if (controller.signal.aborted) return;
        setWorkspaceBriefs(briefs);
        setProgressLoadError(false);
      })
      .catch(() => { if (!controller.signal.aborted) setProgressLoadError(true); });
    return () => controller.abort();
  }, [activeTab, token, refreshTrigger]);

  useEffect(() => {
    function restoreSection() {
      const sectionId = new URLSearchParams(window.location.search).get('section');
      const section = clientSections.find(item => item.id === sectionId);
      setActiveTab(section?.id ?? 'overview');
    }
    restoreSection();
    window.addEventListener('popstate', restoreSection);
    return () => window.removeEventListener('popstate', restoreSection);
  }, []);

  const handleTabChange = (tabId: ClientSection) => {
    const next = tabId === 'activity' ? 'requests' : tabId;
    if (next === activeTab) return;
    const url = new URL(window.location.href);
    if (next === 'overview') url.searchParams.delete('section');
    else url.searchParams.set('section', next);
    window.history.pushState(null, '', url);
    setActiveTab(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const calculateRealProgress = (): number => {
    if (!selectedProject) return 0;
    if (selectedProject.status === 'completed') return 100;

    const briefs = requests.filter(brief => Number(brief.project_id) === Number(selectedProject.id));
    if (!briefs.length) return 0;
    return Math.round(briefs.reduce((total, brief) => total + (brief.status === 'completed' ? 100 : Number(brief.progress ?? 0)), 0) / briefs.length);
  };

  const handleDeleteWorkspace = async (e: React.MouseEvent, projId: number, projName: string) => {
    e.stopPropagation();
    if (!token) return;
    if (!confirm(`Are you sure you want to delete workspace "${projName}"? All deliverables in this workspace will be deleted.`)) {
      return;
    }
    try {
      await projectApi.delete(token, projId);
      const remaining = projects.filter(p => p.id !== projId);
      setProjects(remaining);
      if (selectedProject?.id === projId) {
        setSelectedProject(remaining.length > 0 ? remaining[0] : null);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete workspace');
    }
  };

  const router = useRouter();

  useEffect(() => {
    const syncTheme = () => {
      const saved = localStorage.getItem('velnora_theme') as 'dark' | 'light' | null;
      const isLight = saved === 'light' || document.documentElement.classList.contains('light-theme') || document.body.classList.contains('light-theme');
      if (isLight) {
        setTheme('light');
        document.documentElement.classList.add('light-theme');
        document.body.classList.add('light-theme');
      } else {
        setTheme('dark');
        document.documentElement.classList.remove('light-theme');
        document.body.classList.remove('light-theme');
      }
    };

    syncTheme();
    window.addEventListener('velnora_theme_changed', syncTheme);
    return () => window.removeEventListener('velnora_theme_changed', syncTheme);
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem('velnora_token');
    if (!storedToken) {
      router.push('/login');
      return;
    }
    setToken(storedToken);
    loadDashboard(storedToken);
  }, []);

  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      loadDashboard(token);
    }, 4000);
    return () => clearInterval(interval);
  }, [token]);

  const loadDashboard = async (authToken: string) => {
    try {
      const me = await authApi.me(authToken);
      setUser(me);

      const workspace = workspaceForRole(me.role);
      if (workspace !== '/dashboard') {
        router.replace(workspace);
        return;
      }

      // Fetch projects from backend
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const projRes = await fetch(`${API_BASE}/projects`, {
        headers: { 'Authorization': `Bearer ${authToken}` },
        cache: 'no-store'
      });
      let clientProjects: any[] = [];
      if (projRes.ok) {
        const data = await projRes.json();
        // Strict client-side isolation to guarantee only this client's workspaces are shown
        clientProjects = (data || []).filter((p: any) => {
          const clientId = p.client_id !== undefined ? p.client_id : p.clientID;
          if (clientId !== undefined && clientId !== null) {
            return Number(clientId) === Number(me.id) &&
              !(me.name?.trim() === 'Aditya Kumar' && p.name?.trim() === 'Aditya Kumar Growth Campaign');
          }
          return false;
        });

        setProjects(clientProjects);
        if (clientProjects.length > 0) {
          setSelectedProject((prev: any) => {
            if (!prev) return clientProjects[0];
            const match = clientProjects.find(p => p.id === prev.id);
            return match || clientProjects[0];
          });
        } else {
          setSelectedProject(null);
        }
      }

      try {
        const reqs = await creativeRequestApi.list(authToken, { limit: 50 });
        setRequests(reqs.requests ?? []);
      } catch {
        setRequests([]);
      }
    } catch {
      localStorage.removeItem('velnora_token');
      setToken(null);
      setUser(null);
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProject = (proj: any) => {
    setSelectedProject(proj);
  };

  const handleLogout = async () => {
    localStorage.removeItem('velnora_token');
    const { supabase } = await import('@/lib/supabase');
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // The local VELNORA session has already been cleared.
    }
    router.push('/login');
  };

  const handleApplyService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !token) return;
    setSubmittingApply(true);

    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const bodyPayload = {
        name: selectedProduct.name,
        budget: newBudget,
        requirements: newReqs,
        delivery_date: newDeliveryDate ? new Date(newDeliveryDate).toISOString() : null
      };

      const res = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bodyPayload)
      });

      if (res.ok) {
        setShowApplyModal(false);
        setNewBudget('');
        setNewReqs('');
        setNewDeliveryDate('');
        // Reload dashboard
        loadDashboard(token);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingApply(false);
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject || !ticketMessage || !token || !selectedProject) return;
    setTicketStatus('loading');
    
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const res = await fetch(`${API_BASE}/support/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          project_id: selectedProject.id,
          subject: ticketSubject,
          created_by: user.id
        })
      });
      if (res.ok) {
        const t = await res.json();
        await fetch(`${API_BASE}/support/tickets/${t.id}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            sender_id: user.id,
            message: ticketMessage
          })
        });
        // Also save as a real task in DB
        await fetch(`${API_BASE}/projects/${selectedProject.id}/tasks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ title: ticketSubject })
        });

        setTicketStatus('success');
        setTicketSubject('');
        setTicketMessage('');
      } else {
        setTicketStatus('error');
      }
    } catch (err) {
      console.error(err);
      setTicketStatus('error');
    }
  };

  if (loading) {
    return (
      <div className="portal-loading" role="status">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand-mist/30 border-t-brand-turquoise rounded-full animate-spin" />
          <p className="text-gray-400 font-semibold animate-pulse">Loading your workspace…</p>
        </div>
      </div>
    );
  }

  const progress = Math.max(0, Math.min(100, calculateRealProgress()));
  const targetDate = selectedProject?.delivery_date ? new Date(selectedProject.delivery_date) : null;
  const section = clientSections.find((item) => item.id === activeTab) ?? clientSections[0];
  const showWorkspacePicker = activeTab !== 'profile' && activeTab !== 'services';
  const briefQuery = briefSearch.trim().toLowerCase();
  const visibleBriefs = (workspaceBriefs ?? []).filter(brief => {
    if (selectedProject && (selectedProject.id > 0 ? Number(brief.project_id) !== Number(selectedProject.id) : Boolean(brief.project_id))) return false;
    if (briefStatus && brief.status !== briefStatus) return false;
    return !briefQuery || [brief.title, brief.description, brief.service_type, String(brief.id), '#' + brief.id, brief.project_name]
      .some(value => value?.toLowerCase().includes(briefQuery));
  });

  return (
    <PortalShell label="Client portal" sections={clientSections} active={activeTab} onSelect={handleTabChange}
      mobileNavigation={false}
      userName={user?.name} onSignOut={handleLogout} actions={<>
            <button type="button" className="portal-icon-button client-menu-trigger" aria-label="Open navigation" aria-haspopup="dialog" onClick={() => {
              setShowNotifications(false);
              setShowClientMenu(true);
            }}><Menu size={19} aria-hidden="true" /></button>
            <div className="relative">
              <button
                onClick={() => { if (!showNotifications) notificationRefresh.current?.(); setShowNotifications(!showNotifications); }}
                className="portal-icon-button"
                aria-label={unreadCount ? `${unreadCount} unread updates` : 'Notifications'}
                aria-expanded={showNotifications}
                title="Notifications"
              >
                <Bell className="w-3.5 h-3.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-500 text-[8px] font-black text-white flex items-center justify-center animate-pulse shadow-md">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Dropdown menu */}
              <AnimatePresence>
                {showNotifications && (
                  <>
                    {/* Invisible overlay to close dropdown on click outside */}
                    <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                    
                    <motion.div
                      initial={{ opacity: 0, y: 15, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 15, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className={`portal-notifications absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl border z-50 p-4 shadow-2xl flex flex-col max-h-[440px] overflow-hidden ${
                        theme === 'light'
                          ? 'bg-white/98 border-purple-200 text-slate-900 shadow-[0_20px_50px_rgba(124,58,237,0.15)]'
                          : 'bg-[#0c051e]/98 border-purple-500/30 text-white shadow-[0_20px_50px_rgba(0,0,0,0.8)] backdrop-blur-2xl'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-purple-500/20 mb-3 shrink-0">
                        <span className="text-xs font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 font-display">Campaign Activity Log</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={() => void markNotificationsRead()} disabled={markingNotifications}
                            className="text-[10px] text-slate-500 hover:text-purple-600 dark:text-gray-400 dark:hover:text-white transition-colors uppercase font-bold cursor-pointer"
                          >
                            Mark all as read
                          </button>
                        )}
                      </div>

                      {notificationError && <p role="alert" className="pb-2 text-xs">{notificationError}</p>}
                      {notifications.length === 0 && !notificationError ? (
                        <div className="text-center py-8 text-xs text-slate-500 dark:text-gray-400 font-medium">
                          No recent updates.
                        </div>
                      ) : (
                        <div 
                          className="space-y-2.5 overflow-y-auto max-h-[340px] pr-1.5 custom-scrollbar overscroll-contain"
                          style={{ touchAction: 'pan-y' }}
                          onWheel={(e) => e.stopPropagation()}
                          onTouchMove={(e) => e.stopPropagation()}
                        >
                          {notifications.map((n) => (
                            <div 
                              key={n.id} 
                              className={`p-3 rounded-xl border transition-all flex gap-3 items-start text-left ${
                                theme === 'light'
                                  ? 'bg-purple-50/50 hover:bg-purple-50 border-purple-100/80 shadow-xs'
                                  : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/5'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                n.read ? 'text-slate-500 dark:text-gray-400' :
                                'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                              }`}>
                                <Bell className="w-4 h-4" aria-hidden="true" />
                              </div>
                              <div className="space-y-0.5 flex-1 min-w-0">
                                <div className="text-xs font-black text-slate-900 dark:text-white truncate">{n.title}</div>
                                <div className="text-[11px] text-slate-600 dark:text-gray-300 leading-relaxed break-words">{n.message}</div>
                                <div className="text-[9px] text-slate-400 dark:text-gray-500 font-mono pt-1">
                                  {new Date(n.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
      </>}>
      <main id="portal-main" className="portal-content" tabIndex={-1}>
        {showClientMenu && (
          <PortalDialog title="Navigate" description="" className="client-menu-dialog" onDismiss={() => setShowClientMenu(false)}>
            <nav className="client-mobile-menu" aria-label="Client sections">
              {clientSections.map(({ id, label, icon: Icon }) => (
                <button type="button" key={id} aria-current={id === activeTab ? 'page' : undefined} onClick={() => {
                  setShowClientMenu(false);
                  handleTabChange(id);
                }}><Icon size={18} aria-hidden="true" /> <span>{label}</span></button>
              ))}
            </nav>
          </PortalDialog>
        )}
        <PortalPageHeading title={activeTab === 'overview' ? 'Your workspace' : section.label} description={section.description}>
          {(activeTab === 'overview' || activeTab === 'requests') && token && user?.role === 'client' && (
            <button type="button" className={activeTab === 'overview' ? 'portal-primary client-overview-brief-button' : 'portal-primary'} onClick={() => setShowRequestModal(true)}>
              <Plus size={17} aria-hidden="true" /> Request creative work
            </button>
          )}
        </PortalPageHeading>

        {showWorkspacePicker && (
          <section className="portal-workspaces portal-surface client-workspaces-desktop" aria-labelledby="workspace-list-heading">
            <div className="portal-workspace-heading">
              <div className="portal-section-heading">
                <h2 id="workspace-list-heading">Workspaces</h2>
                <span>{projects.length}</span>
              </div>
              <button type="button" className="portal-secondary" onClick={() => setShowCreateWorkspaceModal(true)}>
                <Plus size={16} aria-hidden="true" /> New workspace
              </button>
            </div>
            {projects.length ? (
              <ul className="portal-workspace-list">
                {projects.map((project) => (
                  <li key={project.id} data-selected={selectedProject?.id === project.id}>
                    <button type="button" className="portal-workspace-select" aria-pressed={selectedProject?.id === project.id} onClick={() => handleSelectProject(project)}>
                      <Briefcase size={17} aria-hidden="true" />
                      <span>{project.name}</span>
                      {project.status && <small>{project.status.replaceAll('_', ' ')}</small>}
                    </button>
                    <button type="button" className="portal-workspace-delete" onClick={(event) => handleDeleteWorkspace(event, project.id, project.name)} aria-label={`Delete workspace ${project.name}`}>
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p>Create a workspace to organize your briefs and deliverables in one place.</p>}
          </section>
        )}

        {showWorkspacePicker && activeTab !== 'overview' && selectedProject && (
          <button type="button" className="portal-secondary client-mobile-current" onClick={() => setShowWorkspaceManager(true)}>
            <Briefcase size={16} aria-hidden="true" /> {selectedProject.name}
          </button>
        )}

        {activeTab === 'overview' && (
          <section className="portal-surface client-mobile-overview" aria-label="Workspace at a glance">
            {selectedProject ? <>
              <div className="client-workspace-card-heading">
                <div>
                  <p className="portal-kicker">Current workspace</p>
                  <h2>{selectedProject.name}</h2>
                </div>
                <button type="button" className="portal-secondary" onClick={() => setShowWorkspaceManager(true)}>Workspaces</button>
              </div>
              <div className="client-workspace-progress">
                <span>{String(selectedProject.status ?? 'pending').replaceAll('_', ' ')}</span>
                <strong>{progress}% complete</strong>
                <progress max={100} value={progress} aria-label="Workspace progress">{progress}%</progress>
              </div>
              <button type="button" className="portal-primary" onClick={() => setShowRequestModal(true)}><Plus size={17} aria-hidden="true" /> Request creative work</button>
              <div className="client-mobile-actions">
                <button type="button" className="portal-secondary" onClick={() => handleTabChange('requests')}><Briefcase size={17} aria-hidden="true" /> Creative briefs</button>
                <button type="button" className="portal-secondary" onClick={() => handleTabChange('messages')}><MessageSquare size={17} aria-hidden="true" /> Messages</button>
                <button type="button" className="portal-secondary" onClick={() => handleTabChange('assets')}><FolderOpen size={17} aria-hidden="true" /> Files</button>
                <button type="button" className="portal-secondary" onClick={() => handleTabChange('tasks')}><LifeBuoy size={17} aria-hidden="true" /> Support</button>
              </div>
            </> : <>
              <h2>{projects.length ? 'Choose a workspace' : 'Create your first workspace'}</h2>
              <p>{projects.length ? 'Select a project to see your briefs, messages, and files.' : 'A workspace keeps your briefs, messages, and files together.'}</p>
              <button type="button" className="portal-primary" onClick={() => projects.length ? setShowWorkspaceManager(true) : setShowCreateWorkspaceModal(true)}>
                {projects.length ? 'Choose workspace' : 'Create workspace'}
              </button>
            </>}
          </section>
        )}

        {showWorkspaceManager && (
          <PortalDialog title="Your workspaces" description="Select the project you want to work on." className="client-workspace-dialog" onDismiss={() => setShowWorkspaceManager(false)}>
            <ul className="portal-workspace-list client-workspace-list">
              {projects.map(project => (
                <li key={project.id} data-selected={project.id === selectedProject?.id}>
                  <button type="button" className="portal-workspace-select" aria-pressed={project.id === selectedProject?.id} onClick={() => {
                    handleSelectProject(project);
                    setShowWorkspaceManager(false);
                  }}>
                    <Briefcase size={17} aria-hidden="true" /> <span>{project.name}</span>
                  </button>
                  <button type="button" className="portal-workspace-delete" onClick={event => handleDeleteWorkspace(event, project.id, project.name)} aria-label={'Delete workspace ' + project.name}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="portal-dialog-actions">
              <button type="button" className="portal-secondary" onClick={() => {
                setShowWorkspaceManager(false);
                setShowCreateWorkspaceModal(true);
              }}><Plus size={16} aria-hidden="true" /> Create a separate workspace</button>
            </div>
          </PortalDialog>
        )}

        {token && user?.role === 'client' && (
          <button type="button" className="portal-primary client-assistant-launch" aria-haspopup="dialog" onClick={() => setShowAssistant(true)}>
            <Sparkles size={18} aria-hidden="true" /> <span>Ask assistant</span>
          </button>
        )}

        {showAssistant && token && user?.role === 'client' && (
          <ClientAssistant key={user.id + ':' + user.email} token={token} user={user} onUserUpdated={setUser} projects={projects} selectedProject={selectedProject}
            onClose={() => setShowAssistant(false)}
            onNavigate={destination => { setShowAssistant(false); handleTabChange(destination); }}
            onChange={() => setRefreshTrigger(current => current + 1)}
            onSupportDraft={(projectId, subject, message) => {
              const project = projects.find(item => item.id === projectId);
              if (!project) return;
              handleSelectProject(project);
              setTicketSubject(subject);
              setTicketMessage(message);
              setTicketStatus('idle');
              setShowAssistant(false);
              handleTabChange('tasks');
            }}
            onWorkspaceCreated={workspace => {
              setProjects(current => [workspace, ...current.filter(item => item.id !== workspace.id)]);
              handleSelectProject(workspace);
            }}
          />
        )}

        {/* ── TAB 1: OVERVIEW SNAPSHOT ── */}
        {activeTab === 'overview' && (
          <div className="space-y-8 client-overview-desktop">
            {selectedProject && (
              <section className="portal-campaign" aria-labelledby="current-workspace-heading">
                <div>
                  <p className="portal-kicker">Selected workspace</p>
                  <h2 id="current-workspace-heading">{selectedProject.name}</h2>
                  <dl className="portal-campaign-details">
                    <div><dt>Status</dt><dd>{(selectedProject.status || 'Pending').replaceAll('_', ' ')}</dd></div>
                    <div><dt>Phase</dt><dd>Phase {selectedProject.verification_phase || 1}</dd></div>
                    <div><dt>Budget</dt><dd>{selectedProject.budget || 'Custom scope'}</dd></div>
                    {targetDate && Number.isFinite(targetDate.getTime()) && (
                      <div><dt>Target delivery</dt><dd>{targetDate.toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' })}</dd></div>
                    )}
                  </dl>
                </div>
                <div className="portal-campaign-progress">
                  <div><label htmlFor="campaign-progress">Estimated progress</label><strong>{progress}%</strong></div>
                  <progress id="campaign-progress" value={progress} max={100} />
                  {progress === 100 && (
                    <button type="button" className="portal-campaign-delete" onClick={(event) => handleDeleteWorkspace(event, selectedProject.id, selectedProject.name)}>
                      <Trash2 size={14} aria-hidden="true" /> Archive / delete
                    </button>
                  )}
                </div>
              </section>
            )}

            <div className="portal-metrics portal-client-metrics" aria-label="Workspace activity">
              <PortalMetric label="Creative briefs" value={requests.length} icon={Briefcase} onClick={() => handleTabChange('requests')} />
            </div>

            {/* Overview 2-Column Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Left 2 Cols: Metrics Overview + Quick Links */}
              <div className="lg:col-span-2 space-y-8">
                
                {/* Quick Links / Next Step Entry Shortcuts */}
                <div className="space-y-3">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-gray-400">Quick Campaign Actions</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <button
                      onClick={() => handleTabChange('requests')}
                      className="p-5 rounded-2xl glass-panel bg-white/80 dark:bg-[rgba(255,255,255,0.06)] border border-slate-200/90 dark:border-white/12 hover:bg-white/95 dark:hover:bg-purple-600/10 hover:border-purple-500/40 transition-all text-left group cursor-pointer shadow-sm"
                    >
                      <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-700 dark:text-purple-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-purple-700 dark:group-hover:text-purple-300 transition-colors flex items-center justify-between">
                        Submit Design Brief <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-1 transition-transform" />
                      </h3>
                      <p className="text-[10px] text-slate-600 dark:text-gray-400 mt-1">Request custom graphics, reels, or brand assets.</p>
                    </button>

                    <button
                      onClick={() => handleTabChange('services')}
                      className="p-5 rounded-2xl glass-panel bg-white/80 dark:bg-[rgba(255,255,255,0.06)] border border-slate-200/90 dark:border-white/12 hover:bg-white/95 dark:hover:bg-cyan-600/10 hover:border-cyan-500/40 transition-all text-left group cursor-pointer shadow-sm"
                    >
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-700 dark:text-cyan-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-300 transition-colors flex items-center justify-between">
                        Browse Services <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-1 transition-transform" />
                      </h3>
                      <p className="text-[10px] text-slate-600 dark:text-gray-400 mt-1">Order growth packages &amp; monthly deliverables.</p>
                    </button>

                    <button
                      onClick={() => handleTabChange('assets')}
                      className="p-5 rounded-2xl glass-panel bg-white/80 dark:bg-[rgba(255,255,255,0.06)] border border-slate-200/90 dark:border-white/12 hover:bg-white/95 dark:hover:bg-emerald-600/10 hover:border-emerald-500/40 transition-all text-left group cursor-pointer shadow-sm"
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <FolderOpen className="w-5 h-5" />
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors flex items-center justify-between">
                        View Asset Library <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-1 transition-transform" />
                      </h3>
                      <p className="text-[10px] text-slate-600 dark:text-gray-400 mt-1">Access &amp; download approved final files.</p>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right 1 Col: Verification Flow Stepper + What's Next Card */}
              <div className="space-y-8">
                
                {/* Verification Flow Connected Stepper */}
                {selectedProject && (
                  <div className="portal-tab-panel portal-surface">
                    <h2 className="portal-subheading mb-4">Verification flow</h2>
                    
                    <div className="relative space-y-6 pl-2">
                      {/* Stepper connected vertical line */}
                      <div className="absolute top-3 left-[19px] bottom-3 w-0.5 bg-slate-200 dark:bg-white/10 z-0" />
                      <div 
                        className="absolute top-3 left-[19px] w-0.5 bg-gradient-to-b from-emerald-500 to-purple-600 z-0 transition-all duration-700" 
                        style={{ height: selectedProject.verification_phase === 1 ? '30%' : selectedProject.verification_phase === 2 ? '65%' : '100%' }}
                      />

                      {/* Step 1 */}
                      <div className="flex gap-4 items-start relative z-10">
                        {selectedProject.verification_phase > 1 ? (
                          <div className="w-7 h-7 rounded-full bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)] flex items-center justify-center shrink-0">
                            <Check className="w-4 h-4" />
                          </div>
                        ) : selectedProject.verification_phase === 1 ? (
                          <div className="w-7 h-7 rounded-full bg-[var(--portal-active)] text-[var(--portal-accent-ink)] flex items-center justify-center font-extrabold text-xs shrink-0 animate-pulse">
                            1
                          </div>
                        ) : (
                          <div className="w-7 h-7 rounded-full border border-slate-300 dark:border-white/20 bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-gray-400 flex items-center justify-center font-bold text-xs shrink-0">
                            1
                          </div>
                        )}
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white">Intake &amp; Requirements</h4>
                          <p className="text-[10px] text-slate-600 dark:text-gray-400">Specifications logged &amp; initial brief verified.</p>
                        </div>
                      </div>

                      {/* Step 2 */}
                      <div className="flex gap-4 items-start relative z-10">
                        {selectedProject.verification_phase > 2 ? (
                          <div className="w-7 h-7 rounded-full bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)] flex items-center justify-center shrink-0">
                            <Check className="w-4 h-4" />
                          </div>
                        ) : selectedProject.verification_phase === 2 ? (
                          <div className="w-7 h-7 rounded-full bg-[var(--portal-active)] text-[var(--portal-accent-ink)] flex items-center justify-center font-extrabold text-xs shrink-0 animate-pulse">
                            2
                          </div>
                        ) : (
                          <div className="w-7 h-7 rounded-full border border-slate-300 dark:border-white/20 bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-gray-400 flex items-center justify-center font-bold text-xs shrink-0">
                            2
                          </div>
                        )}
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white">Auditing &amp; Assignments</h4>
                          <p className="text-[10px] text-slate-600 dark:text-gray-400">Campaign scope evaluated and dedicated team assigned.</p>
                        </div>
                      </div>

                      {/* Step 3 */}
                      <div className="flex gap-4 items-start relative z-10">
                        {selectedProject.verification_phase > 3 ? (
                          <div className="w-7 h-7 rounded-full bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)] flex items-center justify-center shrink-0">
                            <Check className="w-4 h-4" />
                          </div>
                        ) : selectedProject.verification_phase === 3 ? (
                          <div className="w-7 h-7 rounded-full bg-[var(--portal-active)] text-[var(--portal-accent-ink)] flex items-center justify-center font-extrabold text-xs shrink-0 animate-pulse">
                            3
                          </div>
                        ) : (
                          <div className="w-7 h-7 rounded-full border border-slate-300 dark:border-white/20 bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-gray-400 flex items-center justify-center font-bold text-xs shrink-0">
                            3
                          </div>
                        )}
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white">Execution &amp; Delivery</h4>
                          <p className="text-[10px] text-slate-600 dark:text-gray-400">Creative assets delivered for client review &amp; launch.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* NEW "What's Next" Expectation Card */}
                <div className="glass-panel bg-gradient-to-br from-purple-500/10 via-purple-600/5 to-cyan-500/10 border border-purple-500/25 rounded-3xl p-6 shadow-sm dark:shadow-xl backdrop-blur-xl relative overflow-hidden">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-500/30 text-purple-600 dark:text-purple-300 flex items-center justify-center">
                      <Rocket className="w-4 h-4 text-purple-600 dark:text-cyan-400" />
                    </div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">What's Next for Your Campaign</h3>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-gray-300 mb-4">
                    Your campaign strategist is auditing your brand parameters. A dedicated design lead will be assigned within 48 hours. Submit your first creative brief to accelerate intake!
                  </p>
                  <button
                    onClick={() => handleTabChange('requests')}
                    className="w-full py-2.5 rounded-xl portal-primary text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md shadow-purple-500/25 cursor-pointer"
                  >
                    Go to Design Requests <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'requests' && token && user && (
          <div className="space-y-4">
            <section className="portal-surface client-brief-search" aria-label="Filter briefs">
              <label>
                <span>Search briefs</span>
                <span className="client-brief-search-field">
                  <Search size={18} aria-hidden="true" />
                  <input type="search" value={briefSearch} placeholder="Brief name or number"
                    onChange={event => setBriefSearch(event.target.value)} />
                </span>
              </label>
              <label>
                <span>Status</span>
                <select value={briefStatus} onChange={event => setBriefStatus(event.target.value)}>
                  <option value="">All statuses</option>
                  {Object.entries(briefStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </section>
            {progressLoadError ? <p role="alert">Could not load workspace progress. <button type="button" className="portal-secondary" onClick={() => setRefreshTrigger(value => value + 1)}>Retry</button></p>
              : !workspaceBriefs ? <p role="status">Loading workspace progress…</p>
              : <AssignmentWorkflow token={token} user={user} clientBriefs={visibleBriefs} isSearching={Boolean(briefQuery || briefStatus)}
                onChange={() => setRefreshTrigger(value => value + 1)} />}
          </div>
        )}

        {/* ── TAB: MESSAGES & BRIEF COLLABORATION ── */}
        {activeTab === 'messages' && token && user && (
          <div className="min-w-0">
            <CreativeDiscussionHub 
              token={token} 
              user={user} 
              selectedProjectId={selectedProject?.id}
              selectedProjectName={selectedProject?.name}
            />
          </div>
        )}

        {/* ── TAB 3: CREATIVE ASSETS ── */}
        {activeTab === 'assets' && token && user && (
          <div className="space-y-4">
            <CreativeAssetLibrary 
              token={token} 
              user={user} 
              projects={projects} 
              activeProjectId={selectedProject?.id}
              activeProjectName={selectedProject?.name}
            />
          </div>
        )}

        {/* ── TAB 4: ORDER SERVICES ── */}
        {activeTab === 'services' && (
          <div className="space-y-6">
            <div className="glass-panel bg-[rgba(255,255,255,0.05)] border border-white/12 rounded-3xl p-6 shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-black tracking-widest text-purple-400 uppercase block mb-1">Catalog &amp; Pricing</span>
                  <h2 className="text-xl font-black text-white light:text-slate-900">Order Agency Services</h2>
                  <p className="text-xs text-gray-400 light:text-slate-600">Select one-off deliverables or recurring monthly growth retainers.</p>
                </div>

                {/* Search & Category Filter Pills */}
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    placeholder="Search services..."
                    value={dashboardSearchQuery}
                    onChange={(e) => setDashboardSearchQuery(e.target.value)}
                    className="rounded-xl px-3.5 py-2 text-xs outline-none border transition-all bg-white/[0.04] border-white/10 text-white focus:border-purple-500/60 light:bg-white light:border-slate-200 light:text-slate-900 w-48 sm:w-64"
                  />
                  <div className="flex p-1 rounded-xl bg-white/[0.04] border border-white/10 light:bg-slate-100 light:border-slate-200 text-[10px] font-bold">
                    {(['all', 'single', 'monthly'] as const).map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setDashboardServiceFilter(filter)}
                        className={`px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                          dashboardServiceFilter === filter
                            ? 'bg-purple-600 text-white shadow-md shadow-purple-900/40'
                            : 'text-gray-400 hover:text-white light:text-slate-600'
                        }`}
                      >
                        {filter === 'single' ? 'One-time' : filter}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Services Sub-cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {pricingStatus === 'loading' && <p role="status" className="col-span-full">Loading service prices…</p>}
                {pricingStatus === 'error' && (
                  <div role="status" className="col-span-full flex flex-wrap items-center gap-3">
                    <p>Service prices are temporarily unavailable.</p>
                    <button type="button" className="underline" onClick={() => setPricingAttempt((attempt) => attempt + 1)}>Retry loading prices</button>
                  </div>
                )}
                {pricingStatus === 'ready' && visibleServices.length === 0 && <p className="col-span-full">No matching services are listed.</p>}
                {pricingStatus === 'ready' && visibleServices
                  .map(prod => (
                    <div 
                      key={prod.id} 
                      className="auth-glass-card p-6 rounded-3xl backdrop-blur-xl hover:scale-[1.02] hover:border-purple-500/50 transition-all duration-300 flex flex-col justify-between group shadow-lg relative overflow-hidden"
                    >
                      {/* Subtle Ambient Glow */}
                      <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-purple-600/15 blur-2xl pointer-events-none group-hover:bg-purple-500/25 transition-all" />

                      <div>
                        {/* Header: Title & Category Pill */}
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0">
                              <Sparkles className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="font-black text-base text-white light:text-slate-900 group-hover:text-purple-300 transition-colors leading-snug">
                                {prod.name}
                              </h4>
                              {prod.category && (
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300 dark:text-purple-300">
                                  {prod.category === 'monthly' ? 'Monthly Retainer' : 'One-Time Deliverable'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="my-3 rounded-xl border border-[var(--border)] p-3">
                          <ServicePrice item={prod} />
                        </div>

                        {/* High-Contrast Description */}
                        <p className="text-xs leading-relaxed mb-4 text-gray-200 light:text-slate-700 font-medium">
                          {prod.description}
                        </p>

                        {/* Features List */}
                        {prod.features && prod.features.length > 0 && (
                          <div className="space-y-1.5 mb-5 pt-2 border-t border-white/10 light:border-slate-200">
                            {prod.features.slice(0, 3).map((feat: string, fIdx: number) => (
                              <div key={fIdx} className="flex items-center gap-2 text-[11px] text-gray-300 light:text-slate-600 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                <span className="truncate">{feat}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => {
                          setSelectedProduct(prod);
                          setShowApplyModal(true);
                        }}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 hover:from-purple-500 hover:to-pink-600 text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-md shadow-purple-500/25 hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 border border-purple-400/30 mt-2"
                      >
                        <Rocket className="w-4 h-4" /> Apply &amp; Start Brief
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="glass-panel bg-[rgba(255,255,255,0.05)] border border-white/12 rounded-3xl p-6 sm:p-8 shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl">
              <div className="flex items-center gap-2.5 mb-2">
                <MessageSquare className="w-5 h-5 text-purple-400" />
                <h2 className="text-lg font-black text-white light:text-slate-900">Log Custom Tasks &amp; Requirements</h2>
              </div>
              <p className="text-xs text-gray-400 light:text-slate-600 mb-6">Need a specific design deliverable not listed in standard packages? Log guidelines below for direct review by your campaign architect.</p>

              {ticketStatus === 'success' ? (
                <div className="text-center py-8 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                  <h3 className="text-sm font-bold mb-1 text-white light:text-slate-900">Requirement Logged Successfully!</h3>
                  <p className="text-xs text-gray-400 light:text-slate-600 max-w-xs mx-auto mb-4">Your deliverable parameters have been recorded into the campaign queue.</p>
                  <button onClick={() => setTicketStatus('idle')} className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-500 transition-all cursor-pointer">
                    Log Another Requirement
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitTicket} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-gray-300 light:text-slate-700">Deliverable Subject</label>
                    <input
                      required value={ticketSubject} onChange={e => setTicketSubject(e.target.value)}
                      placeholder="e.g. Design custom newsletter header &amp; promotional banner"
                      className="w-full rounded-xl px-4 py-3 text-xs outline-none border transition-all bg-white/[0.04] border-white/10 text-white focus:border-purple-500/60 light:bg-white light:border-slate-200 light:text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-gray-300 light:text-slate-700">Details &amp; Visual Guidelines</label>
                    <textarea
                      required value={ticketMessage} onChange={e => setTicketMessage(e.target.value)} rows={5}
                      placeholder="Describe brand guidelines, color palettes, reference links, dimension specifications..."
                      className="w-full rounded-xl px-4 py-3 text-xs resize-none outline-none border transition-all bg-white/[0.04] border-white/10 text-white focus:border-purple-500/60 light:bg-white light:border-slate-200 light:text-slate-900"
                    />
                  </div>
                  <button type="submit" className="gradient-button w-full py-3.5 rounded-xl font-black text-xs text-white transition-all shadow-lg shadow-purple-900/40 cursor-pointer">
                    Log Deliverable Requirement
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ── Tab View: Profile & Account Settings ── */}
        {activeTab === 'profile' && token && user && (
          <ClientProfileSettings
            user={user}
            token={token}
            onUserUpdated={(updatedUser) => setUser(updatedUser)}
          />
        )}
      </main>

      {/* ── Intake Verification Phase Modal ── */}
      {showApplyModal && selectedProduct && token && (
        <ApplyServiceModal
          product={selectedProduct}
          token={token}
          onClose={() => setShowApplyModal(false)}
          onSuccess={() => {
            setShowApplyModal(false);
            if (token) loadDashboard(token);
          }}
        />
      )}

      {/* Creative Request Brief Modal */}
      {showRequestModal && token && (
        <CreativeRequestModal
          token={token}
          projects={projects}
          defaultProjectId={selectedProject?.id}
          onClose={() => setShowRequestModal(false)}
          onSuccess={() => {
            setShowRequestModal(false);
            setRefreshTrigger(previous => previous + 1);
            handleTabChange('requests');
            void loadDashboard(token);
          }}
        />
      )}

      {showCreateWorkspaceModal && (
        <PortalDialog title="New workspace" description="Keep related briefs, files, and conversations together." onDismiss={() => setShowCreateWorkspaceModal(false)}>
          <form onSubmit={handleCreateWorkspace} className="portal-form">
            <label htmlFor="workspace-name">
              Workspace name
              <input id="workspace-name" type="text" required autoFocus placeholder="e.g. Holiday campaign" value={wsName} onChange={(event) => setWsName(event.target.value)} />
            </label>
            <label htmlFor="workspace-scope">
              Scope and goals
              <textarea id="workspace-scope" rows={3} placeholder="Describe the campaign goals and deliverables." value={wsRequirements} onChange={(event) => setWsRequirements(event.target.value)} />
            </label>
            <div className="portal-form-row">
              <label htmlFor="workspace-budget">
                Estimated budget
                <input id="workspace-budget" type="text" placeholder="e.g. $1,500" value={wsBudget} onChange={(event) => setWsBudget(event.target.value)} />
              </label>
              <label htmlFor="workspace-delivery">
                Target delivery date
                <input id="workspace-delivery" type="date" value={wsDeliveryDate} onChange={(event) => setWsDeliveryDate(event.target.value)} />
              </label>
            </div>
            <div className="portal-dialog-actions">
              <button type="button" className="portal-secondary" onClick={() => setShowCreateWorkspaceModal(false)}>Cancel</button>
              <button type="submit" className="portal-primary" disabled={submittingWs}>
                {submittingWs && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                {submittingWs ? 'Creating workspace…' : 'Create workspace'}
              </button>
            </div>
          </form>
        </PortalDialog>
      )}
    </PortalShell>
  );
}
