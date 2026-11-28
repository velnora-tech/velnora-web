'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Rocket, CheckCircle, Check, Clock, AlertCircle,
  Send, User, BarChart2, MessageSquare, 
  Activity, CheckSquare, Sparkles, DollarSign, Calendar, List,
  FolderOpen, CheckCircle2, AlertTriangle, Download, HardDrive, Plus, Bell,
  X, ArrowRight, Briefcase, Loader2, Trash2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { authApi, assetApi, creativeRequestApi, DashboardSummary, isCreativeProduction, pricingApi, projectApi, type PricingItem } from '@/lib/api';
import CreativeAssetLibrary from '@/components/CreativeAssetLibrary';
import CreativeRequestModal from '@/components/CreativeRequestModal';
import AssignmentWorkflow from '@/components/AssignmentWorkflow';
import CreativeRequestsList from '@/components/CreativeRequestsList';
import RecentUploadsTimeline from '@/components/RecentUploadsTimeline';
import ApplyServiceModal from '@/components/ApplyServiceModal';
import ServicePrice from '@/components/ServicePrice';
import PortalShell, { PortalDialog, PortalMetric, PortalPageHeading, type PortalSection } from '@/components/PortalShell';
import { workspaceForRole } from '@/lib/workspace';
import CreativeDiscussionHub from '@/components/CreativeDiscussionHub';
import ClientProfileSettings from '@/components/ClientProfileSettings';

type ClientSection = 'overview' | 'requests' | 'messages' | 'assets' | 'services' | 'activity' | 'tasks' | 'profile';
const clientSections: readonly PortalSection<ClientSection>[] = [
  { id: 'overview', label: 'Overview', icon: BarChart2, group: 'Workspace', description: 'Track your workspaces, creative briefs, and campaign deliverables.' },
  { id: 'requests', label: 'Creative briefs', icon: Briefcase, group: 'Workspace', description: 'Follow your briefs from submission through review.' },
  { id: 'messages', label: 'Messages', icon: MessageSquare, group: 'Workspace', description: 'Discuss feedback and decisions with your agency team.' },
  { id: 'assets', label: 'Asset library', icon: FolderOpen, group: 'Workspace', description: 'Find shared files and download campaign deliverables.' },
  { id: 'services', label: 'Services', icon: Sparkles, group: 'Account', description: 'Explore agency services and request a scope of work.' },
  { id: 'activity', label: 'Campaign activity', icon: Activity, group: 'Workspace', description: 'Review campaign milestones, tasks, and tracked KPIs.' },
  { id: 'tasks', label: 'Tasks & requests', icon: CheckSquare, group: 'Workspace', description: 'Share new requirements for the selected workspace.' },
  { id: 'profile', label: 'Profile & security', icon: User, group: 'Account', description: 'Manage your personal details and sign-in settings.' },
];

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any[]>([]);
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
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<PricingItem | null>(null);
  const [newBudget, setNewBudget] = useState('');
  const [newReqs, setNewReqs] = useState('');
  const [newDeliveryDate, setNewDeliveryDate] = useState('');
  const [submittingApply, setSubmittingApply] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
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
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
    try {
      const res = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: wsName.trim(),
          requirements: wsRequirements.trim() || 'Client Workspace',
          budget: wsBudget.trim() || 'Custom Scope',
          delivery_date: wsDeliveryDate ? new Date(wsDeliveryDate).toISOString() : null
        })
      });
      if (res.ok) {
        const newProj = await res.json();
        setProjects(prev => [newProj, ...prev]);
        setSelectedProject(newProj);
        setShowCreateWorkspaceModal(false);
        setWsName('');
        setWsRequirements('');
        setWsBudget('');
        setWsDeliveryDate('');
        loadDashboard(token);
      } else {
        alert('Failed to create workspace.');
      }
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

  const handleTabChange = (tabId: ClientSection) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  // Dynamically calculate real campaign delivery progress percentage from creative requests, tasks & verification phase data
  const calculateRealProgress = (): number => {
    if (!selectedProject) return 0;
    
    // 1. Check creative requests / briefs linked to this project or workspace first
    const projReqs = (requests || []).filter((r: any) => 
      (r.project_id && r.project_id === selectedProject.id) ||
      (r.project_name && r.project_name.toLowerCase() === selectedProject.name.toLowerCase()) ||
      (r.service_type && r.service_type.toLowerCase() === selectedProject.name.toLowerCase())
    );

    if (projReqs.length > 0) {
      const totalProg = projReqs.reduce((acc: number, req: any) => {
        let p = req.progress || 0;
        if (p === 0) {
          if (req.status === 'completed') p = 100;
          else if (req.status === 'review') p = 85;
          else if (req.status === 'needs_revision') p = 60;
          else if (isCreativeProduction(req.status)) p = 50;
          else if (req.status === 'assigned') p = 25;
          else p = 10;
        }
        return acc + p;
      }, 0);
      return Math.round(totalProg / projReqs.length);
    }

    // 2. Check real task completion ratio if tasks exist for this project
    const projTasks = (tasks || []).filter(t => !t.project_id || t.project_id === selectedProject.id);
    if (projTasks.length > 0) {
      const doneTasks = projTasks.filter(t => t.status === 'done').length;
      return Math.round((doneTasks / projTasks.length) * 100);
    }

    // 3. Otherwise, if 0 briefs and 0 tasks exist in this workspace:
    const statusLower = (selectedProject.status || '').toLowerCase();
    if (statusLower === 'completed') return 100;
    
    const vPhase = selectedProject.verification_phase || 1;
    if (vPhase === 3) return 100;
    if (vPhase === 2) return 65;

    const phaseLower = (selectedProject.phase || '').toLowerCase();
    if (phaseLower === 'completed' || phaseLower === 'delivered') return 100;
    if (phaseLower === 'execution' || phaseLower === 'working') return 75;
    if (phaseLower === 'strategy' || phaseLower === 'assigned') return 50;

    // 0 briefs and 0 tasks in Phase 1 = 0%
    return 0;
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
          // Also fetch project details for the active project
          const currentProj = clientProjects.find(p => p.id === selectedProject?.id) || clientProjects[0];
          loadProjectDetails(currentProj.id, authToken);
        } else {
          setSelectedProject(null);
          setTasks([]);
          setKpis([]);
        }
      }

      // Fetch summary
      try {
        const sumRes = await assetApi.summary(authToken);
        setSummary(sumRes);
      } catch {
        setSummary(null);
      }

      // Load client creative requests & build notifications list
      let notifyList: any[] = [];
      try {
        const reqsRes = await creativeRequestApi.list(authToken, { limit: 50 });
        const reqs = reqsRes.requests || [];
        setRequests(reqs);
        reqs.forEach((r: any) => {
          const timestamp = r.updated_at ? new Date(r.updated_at) : new Date(r.created_at);
          if (r.status === 'completed' || r.status === 'approved') {
            notifyList.push({
              id: `req-status-${r.id}-${r.status}`,
              type: 'success',
              title: r.status === 'approved' ? 'Brief Approved' : 'Brief Completed',
              message: `Creative Brief "${r.title}" is ${r.status}. Check the creative asset log.`,
              time: timestamp
            });
          } else if (r.status === 'assigned' || isCreativeProduction(r.status)) {
            notifyList.push({
              id: `req-status-${r.id}-${r.status}`,
              type: 'info',
              title: 'Brief Work in Progress',
              message: `Work is underway on brief "${r.title}".`,
              time: timestamp
            });
          } else if (r.status === 'needs_revision') {
            notifyList.push({
              id: `req-status-${r.id}-revision`,
              type: 'warning',
              title: 'Revision Logged',
              message: `Brief "${r.title}" status changed to revision request.`,
              time: timestamp
            });
          }
        });
      } catch (e) {
        console.warn("Could not load creative brief histories for notifications", e);
      }

      // Add project phase notifications
      if (clientProjects && clientProjects.length > 0) {
        clientProjects.forEach((p: any) => {
          const timestamp = p.created_at ? new Date(p.created_at) : new Date();
          if (p.phase === 'execution') {
            notifyList.push({
              id: `proj-phase-${p.id}-exec`,
              type: 'success',
              title: 'Phase Update: Execution',
              message: `Project "${p.name}" has moved to active execution & delivery.`,
              time: timestamp
            });
          } else if (p.phase === 'strategy') {
            notifyList.push({
              id: `proj-phase-${p.id}-strat`,
              type: 'info',
              title: 'Phase Update: Strategy',
              message: `Project "${p.name}" is now in strategy and competitor audit phase.`,
              time: timestamp
            });
          } else {
            notifyList.push({
              id: `proj-phase-${p.id}-onboarding`,
              type: 'info',
              title: 'Project Initiated',
              message: `Campaign brief created for "${p.name}". Currently in onboarding/intake phase.`,
              time: timestamp
            });
          }
        });
      }

      // Sort notifications by date desc
      notifyList.sort((a, b) => b.time.getTime() - a.time.getTime());
      setNotifications(notifyList);
    } catch {
      localStorage.removeItem('velnora_token');
      setToken(null);
      setUser(null);
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };

  const loadProjectDetails = async (projectId: number, authToken: string) => {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
    setTasks([]);
    setKpis([]);
    try {
      const headers = { Authorization: 'Bearer ' + authToken };
      const projectPath = API_BASE + '/projects/' + projectId;
      const [tasksRes, kpisRes] = await Promise.all([
        fetch(projectPath + '/tasks', { headers }),
        fetch(projectPath + '/kpis', { headers }),
      ]);
      if (tasksRes.ok) setTasks(await tasksRes.json());
      if (kpisRes.ok) setKpis(await kpisRes.json());
    } catch (e) {
      console.error("Failed to load project details:", e);
    }
  };

  const handleSelectProject = (proj: any) => {
    setSelectedProject(proj);
    if (token) {
      loadProjectDetails(proj.id, token);
    }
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

  const handleToggleTask = async (taskId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'done' ? 'todo' : 'done';
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: nextStatus } : t));

    if (!token) return;
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      await fetch(`${API_BASE}/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ status: nextStatus })
      });
    } catch (e) {
      console.error(e);
    }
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
        loadProjectDetails(selectedProject.id, token);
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

  return (
    <PortalShell label="Client portal" sections={clientSections} active={activeTab} onSelect={handleTabChange}
      userName={user?.name} onSignOut={handleLogout} actions={
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="portal-icon-button"
                aria-label="Notifications"
                aria-expanded={showNotifications}
                title="Notifications"
              >
                <Bell className="w-3.5 h-3.5" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-500 text-[8px] font-black text-white flex items-center justify-center animate-pulse shadow-md">
                    {notifications.length}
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
                        {notifications.length > 0 && (
                          <button
                            onClick={() => setNotifications([])}
                            className="text-[10px] text-slate-500 hover:text-purple-600 dark:text-gray-400 dark:hover:text-white transition-colors uppercase font-bold cursor-pointer"
                          >
                            Clear all
                          </button>
                        )}
                      </div>

                      {notifications.length === 0 ? (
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
                                n.type === 'success' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' :
                                n.type === 'warning' ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20' : 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                              }`}>
                                {n.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> :
                                 n.type === 'warning' ? <AlertTriangle className="w-4 h-4" /> : <Rocket className="w-4 h-4" />}
                              </div>
                              <div className="space-y-0.5 flex-1 min-w-0">
                                <div className="text-xs font-black text-slate-900 dark:text-white truncate">{n.title}</div>
                                <div className="text-[11px] text-slate-600 dark:text-gray-300 leading-relaxed break-words">{n.message}</div>
                                <div className="text-[9px] text-slate-400 dark:text-gray-500 font-mono pt-1">
                                  {n.time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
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
      }>
      <main id="portal-main" className="portal-content" tabIndex={-1}>
        <PortalPageHeading title={activeTab === 'overview' ? 'Campaign overview' : section.label} description={section.description}>
          {(activeTab === 'overview' || activeTab === 'requests') && token && user?.role === 'client' && (
            <button type="button" className="portal-primary" onClick={() => setShowRequestModal(true)}>
              <Plus size={17} aria-hidden="true" /> Request creative work
            </button>
          )}
        </PortalPageHeading>

        {showWorkspacePicker && (
          <section className="portal-workspaces portal-surface" aria-labelledby="workspace-list-heading">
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

        {/* ── TAB 1: OVERVIEW SNAPSHOT ── */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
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
              <PortalMetric label="Open tasks" value={tasks.filter((task) => task.status !== 'done').length} icon={CheckSquare} onClick={() => handleTabChange('activity')} />
              <PortalMetric label="Tracked KPIs" value={kpis.length} icon={Activity} onClick={() => handleTabChange('activity')} />
            </div>

            {/* Overview 2-Column Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Left 2 Cols: Metrics Overview + Quick Links */}
              <div className="lg:col-span-2 space-y-8">
                
                {/* Curated High-Impact Metrics */}
                {token && summary && (
                  <div className="space-y-3">
                    <span className="text-[10px] font-black uppercase tracking-wider text-gray-400 light:text-slate-500">Key Performance Snapshot</span>
                    <DashboardSummarySection summary={summary} requests={requests} selectedProject={selectedProject} />
                  </div>
                )}

                {/* Quick Links / Next Step Entry Shortcuts */}
                <div className="space-y-3">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-gray-400">Quick Campaign Actions</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <button
                      onClick={() => setActiveTab('requests')}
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
                      onClick={() => setActiveTab('services')}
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
                      onClick={() => setActiveTab('assets')}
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
                    onClick={() => setActiveTab('requests')}
                    className="w-full py-2.5 rounded-xl portal-primary text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md shadow-purple-500/25 cursor-pointer"
                  >
                    Go to Design Requests <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: DESIGN REQUESTS ── */}
        {activeTab === 'requests' && token && user && (
          <div className="space-y-4">
            <AssignmentWorkflow token={token} user={user} onChange={() => setRefreshTrigger((value) => value + 1)} />
            <CreativeRequestsList 
              token={token} 
              user={user} 
              selectedProjectId={selectedProject?.id}
              selectedProjectName={selectedProject?.name}
              refreshTrigger={refreshTrigger}
              onRefresh={async () => {
                setRefreshTrigger(prev => prev + 1);
                if (token) {
                  const sumRes = await assetApi.summary(token);
                  setSummary(sumRes);
                }
              }}
            />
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

        {/* ── TAB 5: ACTIVITY & KPI TRACKERS ── */}
        {activeTab === 'activity' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 items-stretch">
            {/* Checklist */}
            <div className="glass-panel bg-white/80 dark:bg-[rgba(255,255,255,0.05)] border border-slate-200/90 dark:border-white/12 rounded-3xl p-6 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200/80 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">Campaign Checklist</h2>
                  </div>
                  <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-700 dark:text-purple-300">
                    {tasks.filter(t => t.status === 'done').length} / {tasks.length} Done
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1 scrollbar-thin">
                  {tasks.length === 0 ? (
                    <div className="text-center py-12 flex flex-col items-center justify-center space-y-2">
                      <div className="w-10 h-10 rounded-2xl bg-purple-500/15 border border-purple-500/30 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-lg shadow-purple-500/10">
                        <CheckSquare className="w-5 h-5" />
                      </div>
                      <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">No Checklist Tasks Assigned</h4>
                      <p className="text-[11px] text-slate-600 dark:text-gray-400 max-w-xs">Tasks assigned by your campaign manager will appear here.</p>
                    </div>
                  ) : (
                    tasks.map(task => (
                      <div 
                        key={task.id}
                        onClick={() => handleToggleTask(task.id, task.status)}
                        className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                          task.status === 'done' 
                            ? 'border-purple-500/10 bg-purple-950/20 text-gray-400 light:bg-slate-100 light:border-slate-200' 
                            : 'border-white/10 bg-white/5 hover:border-purple-500/30 text-white light:bg-white light:border-slate-200 light:text-slate-800'
                        }`}
                      >
                        <button className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center transition-all ${
                          task.status === 'done' ? 'bg-purple-600 text-white' : 'border border-gray-400'
                        }`}>
                          {task.status === 'done' && <CheckCircle2 className="w-3 h-3" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-semibold truncate ${
                            task.status === 'done' 
                              ? 'line-through opacity-60' 
                              : 'text-slate-900 dark:text-white'
                          }`}>
                            {task.title}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* KPIs */}
            <div className="glass-panel bg-white/80 dark:bg-[rgba(255,255,255,0.05)] border border-slate-200/90 dark:border-white/12 rounded-3xl p-6 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-200/80 dark:border-white/10">
                  <BarChart2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">KPI Target Trackers</h2>
                </div>

                <div className="space-y-3.5 max-h-[360px] overflow-y-auto pr-1 scrollbar-thin">
                  {kpis.length === 0 ? (
                    <div className="text-center py-12 flex flex-col items-center justify-center space-y-2">
                      <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-500/10">
                        <BarChart2 className="w-5 h-5" />
                      </div>
                      <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">No Target Trackers Established</h4>
                      <p className="text-[11px] text-slate-600 dark:text-gray-400 max-w-xs">Campaign performance targets will appear here once configured.</p>
                    </div>
                  ) : (
                    kpis.map(kpi => {
                      const pct = Math.min(100, Math.round((kpi.current_value / kpi.target_value) * 100));
                      return (
                        <div key={kpi.id} className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-white/5 relative overflow-hidden">
                          <h3 className="text-xs font-bold mb-2 truncate pr-8 text-slate-900 dark:text-gray-200">{kpi.name}</h3>
                          <div className="flex items-baseline gap-1 mb-1.5">
                            <span className="text-lg font-black text-slate-900 dark:text-white">{kpi.current_value.toLocaleString()}</span>
                            <span className="text-[10px] text-slate-500 dark:text-gray-400">/ {kpi.target_value.toLocaleString()} {kpi.unit}</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full overflow-hidden border border-slate-200 dark:border-white/5 bg-slate-200 dark:bg-white/5">
                            <div className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="absolute top-3.5 right-3 text-[10px] font-extrabold text-cyan-600 dark:text-cyan-400">{pct}%</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Recent activity timeline */}
            <div className="h-full">
              {token && (
                <RecentUploadsTimeline 
                  token={token} 
                  refreshTrigger={refreshTrigger} 
                />
              )}
            </div>
          </div>
        )}

        {/* ── TAB 6: LOG CUSTOM TASKS ── */}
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
          onSuccess={async () => {
            setShowRequestModal(false);
            setRefreshTrigger(prev => prev + 1);
            try {
              const sumRes = await assetApi.summary(token);
              setSummary(sumRes);
            } catch (e) {
              console.error(e);
            }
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

function DashboardSummarySection({ 
  summary, 
  requests = [], 
  selectedProject = null, 
}: { 
  summary: any; 
  requests?: any[]; 
  selectedProject?: any; 
}) {
  // Filter briefs specifically for active workspace if selected
  const activeReqs = selectedProject
    ? requests.filter(r => 
        (r.project_id && r.project_id === selectedProject.id) ||
        (r.project_name && r.project_name.toLowerCase() === selectedProject.name.toLowerCase()) ||
        (r.service_type && r.service_type.toLowerCase() === selectedProject.name.toLowerCase())
      )
    : requests;

  const workInProgress = activeReqs.filter(r => 
    r.status === 'pending' || isCreativeProduction(r.status) || r.status === 'assigned' || r.status === 'review'
  ).length;

  const completedBriefs = activeReqs.filter(r => 
    r.status === 'completed' || r.status === 'approved'
  ).length;

  const needsRevision = activeReqs.filter(r => 
    r.status === 'needs_revision'
  ).length;

  const primaryCards = [
    {
      title: 'Total Assets',
      value: summary?.total_assets ?? 0,
      context: summary?.total_assets ? 'Delivered campaign materials' : 'Nothing delivered yet — first assets will appear here.',
      icon: FolderOpen,
    },
    {
      title: 'Approved Assets',
      value: summary?.approved_assets ?? 0,
      context: summary?.approved_assets ? 'Ready for production & launch' : 'No approved deliverables yet — pending review.',
      icon: CheckCircle2,
    },
    {
      title: 'Pending Review',
      value: summary?.pending_review ?? activeReqs.filter(r => r.status === 'review').length,
      context: (summary?.pending_review || activeReqs.filter(r => r.status === 'review').length) ? 'Awaiting client approval' : '0 pending items — log a request to get started.',
      icon: Clock,
    },
  ];

  const secondaryCards = [
    {
      title: 'Needs Revision',
      value: needsRevision,
      context: 'Revision requests logged',
      icon: AlertTriangle,
    },
    {
      title: 'Work In Progress',
      value: workInProgress,
      context: `${workInProgress} active brief${workInProgress === 1 ? '' : 's'} in this workspace`,
      icon: Sparkles,
    },
    {
      title: 'Completed Briefs',
      value: completedBriefs,
      context: 'Finished & approved deliverables',
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="portal-snapshot-grid">
      {[...primaryCards, ...secondaryCards].map((card) => (
        <div key={card.title} className="portal-snapshot portal-surface">
          <span className="portal-metric-icon"><card.icon size={17} aria-hidden="true" /></span>
          <strong>{card.value}</strong>
          <h3>{card.title}</h3>
          <p>{card.context}</p>
        </div>
      ))}
    </div>
  );
}
