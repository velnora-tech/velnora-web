'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle, FolderOpen, CheckSquare, Calendar, Tag, ChevronRight, LayoutDashboard,
  Image as ImageIcon, FileText, MessageSquare, Sparkles, User, RefreshCw,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { authApi, creativeRequestApi, isCreativeProduction } from '@/lib/api';
import CreativeAssetLibrary from '@/components/CreativeAssetLibrary';
import AssignmentWorkflow from '@/components/AssignmentWorkflow';
import CreativeRequestsList from '@/components/CreativeRequestsList';
import CreativeDiscussionHub from '@/components/CreativeDiscussionHub';
import SocialCaptionGenerator from '@/components/SocialCaptionGenerator';
import ClientProfileSettings from '@/components/ClientProfileSettings';
import PersonalAttendance from '@/components/PersonalAttendance';
import RecentUploadsTimeline from '@/components/RecentUploadsTimeline';
import PortalShell, { PortalMetric, PortalPageHeading, type PortalSection } from '@/components/PortalShell';
import { workspaceForRole } from '@/lib/workspace';

type Tab = 'briefs' | 'assets' | 'projects' | 'discussions' | 'attendance' | 'social' | 'profile' | 'workflow';

const employeeSections: readonly PortalSection<Tab>[] = [
  { id: 'briefs', label: 'My briefs', icon: FileText, group: 'Work', description: 'Review assigned briefs, update their status, and share progress.' },
  { id: 'workflow', label: 'Assignment workflow', icon: CheckSquare, group: 'Work', description: 'See your active phases and the work assigned to your reporting team.' },
  { id: 'projects', label: 'My projects', icon: FolderOpen, group: 'Work', description: 'Review projects assigned to you and track their tasks.' },
  { id: 'assets', label: 'Asset library', icon: ImageIcon, group: 'Work', description: 'Upload deliverables and organize assets for your assigned projects.' },
  { id: 'discussions', label: 'Discussions', icon: MessageSquare, group: 'Work', description: 'Discuss feedback with clients and teammates.' },
  { id: 'attendance', label: 'Attendance & leave', icon: Calendar, group: 'Tools & account', description: 'Clock in, review your shifts, and request time off.' },
  { id: 'social', label: 'Social captions', icon: Sparkles, group: 'Tools & account', description: 'Draft platform-specific captions and review saved copy.' },
  { id: 'profile', label: 'Profile & security', icon: User, group: 'Tools & account', description: 'Manage your profile, avatar, and sign-in settings.' },
];

export default function EmployeePage() {
  const [user, setUser] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('briefs');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const router = useRouter();

  const applyProjects = useCallback((nextProjects: typeof projects) => {
    setProjects(nextProjects);
    setSelectedProject((current: typeof selectedProject) => nextProjects.find((project) => project.id === current?.id) ?? nextProjects[0] ?? null);
  }, []);

  // Theme sync
  useEffect(() => {
    const syncTheme = () => {
      const saved = localStorage.getItem('velnora_theme');
      const isLight = saved === 'light' || saved === 'daylight' || document.documentElement.classList.contains('light-theme');
      if (isLight) {
        document.documentElement.classList.add('light-theme', 'light');
        document.body.classList.add('light-theme');
      } else {
        document.documentElement.classList.remove('light-theme', 'light');
        document.body.classList.remove('light-theme');
      }
    };
    syncTheme();
    window.addEventListener('velnora_theme_changed', syncTheme);
    return () => window.removeEventListener('velnora_theme_changed', syncTheme);
  }, []);

  const loadEmployeeData = useCallback(async (authToken: string) => {
    try {
      const me = await authApi.me(authToken);
      if (me.role !== 'employee' && me.role !== 'team') {
        router.replace(workspaceForRole(me.role)); return;
      }
      setUser(me);
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const headers = { Authorization: `Bearer ${authToken}` };

      const [projRes, reqRes] = await Promise.all([
        fetch(`${API_BASE}/projects`, { headers, cache: 'no-store' }),
        creativeRequestApi.list(authToken, { limit: 50 }),
      ]);

      if (projRes.ok) {
        applyProjects(await projRes.json() ?? []);
      }

      const allRequests = reqRes?.requests || [];
      setRequests(allRequests);
    } catch {
      localStorage.removeItem('velnora_token');
      router.push('/login');
    } finally {
      setLoading(false);
    }
  }, [applyProjects, router]);

  useEffect(() => {
    const storedToken = localStorage.getItem('velnora_token');
    if (!storedToken) { router.push('/login'); return; }
    if (new URLSearchParams(window.location.search).get('view') === 'attendance') setActiveTab('attendance');
    setToken(storedToken);
    loadEmployeeData(storedToken);
  }, [loadEmployeeData]);

  // Auto-refresh polling (5s)
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(async () => {
      try {
        const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
        const headers = { Authorization: `Bearer ${token}` };

        const [projRes, reqRes] = await Promise.all([
          fetch(`${API_BASE}/projects`, { headers, cache: 'no-store' }),
          creativeRequestApi.list(token, { limit: 50 }),
        ]);

        if (projRes.ok) {
          applyProjects(await projRes.json() ?? []);
        }

        const fresh = reqRes?.requests || [];
        setRequests(fresh);
      } catch { /* silent */ }
    }, 5000);
    return () => clearInterval(interval);
  }, [applyProjects, token]);

  const projectId = selectedProject?.id;
  useEffect(() => {
    if (!token || projectId == null) return;
    const controller = new AbortController();
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
    fetch(`${apiBase}/projects/${projectId}/tasks`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then((response) => response.ok ? response.json() : []).then((data) => {
      if (!controller.signal.aborted) setTasks(data ?? []);
    }).catch(() => { if (!controller.signal.aborted) setTasks([]); });
    return () => controller.abort();
  }, [projectId, refreshTrigger, token]);

  const handleToggleTask = async (taskId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'done' ? 'todo' : 'done';
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: nextStatus } : t));
    if (!token) return;
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      await fetch(`${API_BASE}/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status: nextStatus })
      });
    } catch (e) { console.error(e); }
  };

  const handleRefresh = async () => {
    if (!token) return;
    setRefreshing(true);
    await loadEmployeeData(token);
    setRefreshTrigger(t => t + 1);
    setRefreshing(false);
  };

  const handleLogout = () => { localStorage.removeItem('velnora_token'); localStorage.removeItem('velnora_user'); router.push('/login'); };

  const doneTasks = tasks.filter((task) => task.status === 'done').length;
  const totalTasks = tasks.length;
  const pendingBriefs = requests.filter((request) => request.status === 'pending' || request.status === 'assigned').length;
  const workingBriefs = requests.filter((request) => isCreativeProduction(request.status)).length;
  const section = employeeSections.find((item) => item.id === activeTab) ?? employeeSections[0];

  const selectTab = (tab: Tab) => {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    if (tab === 'attendance') url.searchParams.set('view', 'attendance');
    else url.searchParams.delete('view');
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (loading) {
    return <div className="portal-loading" role="status">Loading team workspace…</div>;
  }

  return (
    <PortalShell label="Employee workspace" sections={employeeSections} active={activeTab} onSelect={selectTab}
      userName={user?.name} onSignOut={handleLogout} actions={
        activeTab !== 'attendance' && <button type="button" className="portal-icon-button" onClick={handleRefresh} disabled={refreshing} aria-label="Refresh data" title="Refresh data">
          <RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
        </button>
      }>
      <main id="portal-main" className="portal-content" tabIndex={-1}>
        <PortalPageHeading title={section.label} description={section.description}>
          {activeTab !== 'attendance' && <button type="button" className="portal-secondary" onClick={() => selectTab('attendance')}><Calendar size={17} aria-hidden="true" /> Attendance &amp; leave</button>}
        </PortalPageHeading>
        {activeTab === 'attendance' && token && user && <PersonalAttendance token={token} />}
        {(activeTab === 'briefs' || activeTab === 'projects') && (
          <div className="portal-metrics portal-client-metrics" aria-label="Assigned work">
            <PortalMetric label="Assigned projects" value={projects.length} icon={FolderOpen} onClick={() => selectTab('projects')} />
            <PortalMetric label="Pending briefs" value={pendingBriefs} icon={FileText} onClick={() => selectTab('briefs')} />
            <PortalMetric label="Briefs in progress" value={workingBriefs} icon={CheckSquare} onClick={() => selectTab('briefs')} />
          </div>
        )}

        {/* ── MY BRIEFS TAB ── */}
        {activeTab === 'briefs' && token && user && (
          <div>
            <CreativeRequestsList token={token} user={user} refreshTrigger={refreshTrigger} onRefresh={() => setRefreshTrigger(n => n + 1)} />

            {/* Recent Uploads Timeline */}
            <div className="mt-8">
              <RecentUploadsTimeline token={token} />
            </div>
          </div>
        )}

        {/* ── ASSET LIBRARY TAB ── */}
        {activeTab === 'workflow' && token && user && <AssignmentWorkflow token={token} user={user} />}
        {activeTab === 'assets' && token && user && (
          <div>
            <CreativeAssetLibrary token={token} user={user} projects={projects} />
          </div>
        )}

        {/* ── MY PROJECTS TAB ── */}
        {activeTab === 'projects' && (
          <div>

            <div className="portal-operations-grid">
              {/* Project List */}
              <div className="portal-list-scroll space-y-3 custom-scrollbar" data-lenis-prevent tabIndex={0} role="region" aria-label="Assigned projects list">
                {projects.length === 0 ? (
                  <div className="p-12 rounded-2xl border border-dashed border-white/10 light:border-slate-200 text-center">
                    <FolderOpen className="w-10 h-10 text-gray-600 light:text-slate-400 mx-auto mb-3" />
                    <p className="text-gray-500 light:text-slate-700 font-semibold text-sm">No projects assigned to you yet.</p>
                  </div>
                ) : projects.map(p => (
                  <button
                    key={p.id}
                    onClick={() => { if (p.id !== projectId) { setTasks([]); setSelectedProject(p); } }}
                    className="portal-project-row block w-full text-left group"
                    aria-pressed={selectedProject?.id === p.id}
                    data-selected={selectedProject?.id === p.id}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="portal-employee-project-name">{p.name}</span>
                      <ChevronRight className={`w-4 h-4 shrink-0 transition-all ${selectedProject?.id === p.id ? 'text-purple-400' : 'text-gray-600 light:text-slate-400 group-hover:text-gray-400 light:group-hover:text-slate-600'}`} />
                    </div>
                    <div className="flex items-center gap-3 mt-2.5">
                      <span className="flex items-center gap-1 text-[10px] text-gray-500 light:text-slate-700 font-semibold font-semibold">
                        <Tag className="w-2.5 h-2.5" />
                        <span className="uppercase">{p.phase}</span>
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                        p.status === 'active' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' :
                        p.status === 'completed' ? 'bg-purple-500/15 text-purple-400 border border-purple-500/20' :
                        'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                      }`}>{p.status}</span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Project Detail */}
              <div className="min-w-0 space-y-6">
                {selectedProject ? (
                  <>
                    {/* Project Info Card */}
                    <div className="portal-tab-panel portal-surface">
                      <span className="text-[10px] font-bold text-cyan-400 light:text-cyan-600 uppercase tracking-widest block mb-1">Campaign Brief</span>
                      <h2 className="portal-project-title mb-4">{selectedProject.name}</h2>
                      <div className="flex flex-wrap gap-4 mb-5">
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="w-4 h-4 text-purple-400" />
                          <span className="text-gray-500 light:text-slate-700 font-semibold text-xs">Delivery:</span>
                          <span className="text-white light:text-slate-900 font-semibold text-xs">
                            {selectedProject.delivery_date
                              ? new Date(selectedProject.delivery_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                              : 'Not specified'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Tag className="w-4 h-4 text-purple-400" />
                          <span className="text-gray-500 light:text-slate-700 font-semibold text-xs">Phase:</span>
                          <span className="text-white light:text-slate-900 font-semibold text-xs uppercase">{selectedProject.phase}</span>
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-black/30 light:bg-slate-50 border border-white/[0.05] light:border-slate-200 text-gray-400 light:text-slate-600 text-xs leading-relaxed">
                        <span className="font-bold text-gray-200 light:text-slate-800 block mb-1.5">Project Specifications</span>
                        {selectedProject.requirements || 'No specifications provided by the admin.'}
                      </div>
                    </div>

                    {/* Deliverables */}
                    <div className="p-6 rounded-2xl border border-white/[0.08] light:border-slate-200 bg-white/[0.02] light:bg-white backdrop-blur-xl">
                      <div className="flex items-center justify-between mb-5">
                        <h2 className="text-base font-black flex items-center gap-2 text-white light:text-slate-900">
                          <CheckSquare className="w-4 h-4 text-purple-400" />
                          Deliverables
                        </h2>
                        {totalTasks > 0 && (
                          <span className="text-[11px] font-bold text-gray-400 light:text-slate-700 font-semibold">
                            <span className="text-emerald-400">{doneTasks}</span> / {totalTasks} done
                          </span>
                        )}
                      </div>

                      {/* Progress bar */}
                      {totalTasks > 0 && (
                        <div className="mb-5">
                          <div className="h-1.5 rounded-full bg-white/5 light:bg-slate-200 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all duration-500"
                              style={{ width: `${Math.round((doneTasks / totalTasks) * 100)}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="space-y-2.5">
                        {tasks.length === 0 ? (
                          <div className="text-center py-10">
                            <LayoutDashboard className="w-8 h-8 text-gray-600 light:text-slate-400 mx-auto mb-2" />
                            <p className="text-gray-500 light:text-slate-700 font-semibold text-sm">No deliverables yet for this project.</p>
                          </div>
                        ) : tasks.map(task => (
                          <div
                            key={task.id}
                            onClick={() => handleToggleTask(task.id, task.status)}
                            className={`flex items-center gap-3.5 p-3.5 rounded-xl border transition-all cursor-pointer ${
                              task.status === 'done'
                                ? 'border-purple-500/10 light:border-purple-200 bg-purple-950/10 light:bg-purple-50'
                                : 'border-white/[0.05] light:border-slate-200 bg-black/20 light:bg-white hover:border-purple-500/30 light:hover:border-purple-300 hover:bg-white/[0.02] light:hover:bg-purple-50/30'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all ${
                              task.status === 'done' ? 'bg-purple-500' : 'border-2 border-white/20 light:border-slate-300'
                            }`}>
                              {task.status === 'done' && <CheckCircle className="w-3 h-3 text-white" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-semibold truncate ${task.status === 'done' ? 'line-through text-gray-500 light:text-slate-400' : 'text-white light:text-slate-900'}`}>
                                {task.title}
                              </p>
                            </div>
                            <span className={`text-[9px] font-black uppercase tracking-wider shrink-0 ${task.status === 'done' ? 'text-purple-400' : 'text-amber-400'}`}>
                              {task.status === 'done' ? 'done' : 'pending'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-16 rounded-2xl border border-dashed border-white/10 light:border-slate-200 text-center">
                    <FolderOpen className="w-12 h-12 text-gray-600 light:text-slate-400 mx-auto mb-3" />
                    <p className="text-gray-400 light:text-slate-700 font-semibold text-sm">Select a project from the left to view details.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── DISCUSSION HUB TAB ── */}
        {activeTab === 'discussions' && token && user && (
          <div>
            <CreativeDiscussionHub token={token} user={user} />
          </div>
        )}

        {/* ── SOCIAL CAPTIONS TAB ── */}
        {activeTab === 'social' && token && user && (
          <div>
            <SocialCaptionGenerator token={token} />
          </div>
        )}

        {/* ── PROFILE TAB ── */}
        {activeTab === 'profile' && token && user && (
          <div>
            <ClientProfileSettings token={token} user={user} onUserUpdated={(updated: any) => setUser(updated)} />
          </div>
        )}

      </main>
    </PortalShell>
  );
}
