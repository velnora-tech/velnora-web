'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLenis } from 'lenis/react';
import { ArrowUpRight, ChevronDown, FileText, MessageSquare } from 'lucide-react';
import { authApi, creativeProductionStatuses, creativeRequestApi, listAllCreativeRequests, type CreativeRequest, type User } from '@/lib/api';
import CreativeDiscussionHub from './CreativeDiscussionHub';
import { PortalDialog } from './PortalShell';
import './creative-briefs.css';

interface CreativeRequestsListProps {
  token: string;
  user: User;
  selectedProjectId?: number | null;
  selectedProjectName?: string | null;
  refreshTrigger?: number;
  onRefresh?: () => void;
}

type Status = CreativeRequest['status'];

export const briefStatusLabels: Record<Status, string> = {
  pending: 'Pending',
  assigned: 'Assigned',
  working: 'In production',
  designing: 'Designing',
  development: 'In development',
  review: 'In review',
  needs_revision: 'Needs revision',
  approved: 'Approved',
  completed: 'Completed',
  rejected: 'Rejected',
};

const stages: { id: string; label: string; statuses: readonly Status[] }[] = [
  { id: 'intake', label: 'Intake', statuses: ['pending', 'assigned'] },
  { id: 'production', label: 'Production', statuses: creativeProductionStatuses },
  { id: 'review', label: 'Review', statuses: ['review', 'needs_revision'] },
  { id: 'delivered', label: 'Delivered', statuses: ['approved', 'completed'] },
  { id: 'closed', label: 'Closed', statuses: ['rejected'] },
];

const views = [['workspaces', 'Workspaces'], ['pipeline', 'Pipeline'], ['grid', 'Grid']] as const;
const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function workspaceKey(brief: CreativeRequest) {
  return brief.project_id ? `project-${brief.project_id}` : `client-${brief.client_id}-${brief.project_name ?? ''}`;
}

function workspaceName(brief: CreativeRequest) {
  return brief.project_name?.trim() || (brief.client_id ? `Client #${brief.client_id}` : 'General');
}

function groupByWorkspace(briefs: CreativeRequest[]) {
  const groups = new Map<string, { name: string; briefs: CreativeRequest[] }>();
  for (const brief of briefs) {
    const key = workspaceKey(brief);
    if (!groups.has(key)) groups.set(key, { name: workspaceName(brief), briefs: [] });
    groups.get(key)?.briefs.push(brief);
  }
  return [...groups].sort(([, a], [, b]) => a.name.localeCompare(b.name));
}

function briefProgress(brief: CreativeRequest) {
  return Math.max(0, Math.min(100, brief.progress ?? 0));
}

function deadlineLabel(brief: CreativeRequest) {
  const date = new Date(brief.deadline ?? '');
  return Number.isNaN(date.valueOf()) ? 'No deadline' : dateFormat.format(date);
}

function BriefStatus({ status }: { status: Status }) {
  return <span className="brief-status" data-stage={stages.find((stage) => stage.statuses.includes(status))?.id}>{briefStatusLabels[status] ?? status}</span>;
}

export default function CreativeRequestsList({ token, user, selectedProjectId, selectedProjectName, refreshTrigger, onRefresh }: CreativeRequestsListProps) {
  const [requests, setRequests] = useState<CreativeRequest[]>([]);
  const [designers, setDesigners] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [view, setView] = useState<typeof views[number][0]>('workspaces');
  const [stageId, setStageId] = useState<string>();
  const [workspace, setWorkspace] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [detailsId, setDetailsId] = useState<number>();
  const [discussionId, setDiscussionId] = useState<number>();
  const [nextStatus, setNextStatus] = useState<Status>('pending');
  const [statusNote, setStatusNote] = useState('');
  const [progress, setProgress] = useState<number | ''>(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const isAdmin = user.role === 'admin';
  const isTeam = isAdmin || user.role === 'employee' || user.role === 'team';
  const lenis = useLenis();
  const discussionDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const briefs = await listAllCreativeRequests(token, controller.signal);
        if (!controller.signal.aborted) {
          setRequests(briefs);
          setLoadError('');
        }
      } catch {
        if (!controller.signal.aborted) setLoadError('Could not load briefs.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void refresh();
    return () => controller.abort();
  }, [token, refreshTrigger, reload]);

  useEffect(() => {
    if (!isAdmin) return;
    let stopped = false;
    authApi.listUsers(token).then((users) => {
      if (stopped) return;
      const staff = (users ?? []).filter((member) => ['admin', 'employee', 'team'].includes(member.role));
      setDesigners([...new Map(staff.map((member) => [member.id, member])).values()]);
    }).catch(() => { if (!stopped) setDesigners([]); });
    return () => { stopped = true; };
  }, [token, isAdmin]);

  useEffect(() => {
    const dialog = discussionDialog.current;
    if (discussionId === undefined || !dialog) return;
    dialog.showModal();
    const roots = [document.documentElement, document.body].filter((root) => !root.classList.contains('overflow-hidden'));
    roots.forEach((root) => root.classList.add('overflow-hidden'));
    lenis?.stop();
    return () => {
      dialog.close();
      roots.forEach((root) => root.classList.remove('overflow-hidden'));
      lenis?.start();
    };
  }, [discussionId, lenis]);

  const projectScope = requests.filter((brief) => {
    if (selectedProjectId != null) return selectedProjectId > 0 ? brief.project_id === selectedProjectId : !brief.project_id;
    if (!selectedProjectName) return true;
    const name = selectedProjectName.toLowerCase();
    return brief.project_name?.toLowerCase() === name || brief.service_type?.toLowerCase() === name;
  });
  const workspaces = groupByWorkspace(projectScope);
  const activeWorkspace = workspaces.some(([key]) => key === workspace) ? workspace : '';
  const query = search.trim().toLowerCase();
  const filtered = projectScope.filter((brief) =>
    (!activeWorkspace || workspaceKey(brief) === activeWorkspace) &&
    (!status || brief.status === status) &&
    (!query || [brief.title, brief.description, brief.service_type, String(brief.id), '#' + brief.id, workspaceName(brief), isTeam ? brief.assigned_name : undefined].some((text) => text?.toLowerCase().includes(query)))
  );
  const stageLists = stages.map((stage) => ({ ...stage, briefs: filtered.filter((brief) => stage.statuses.includes(brief.status)) }));
  const activeStage = stageLists.find((stage) => stage.id === stageId) ?? stageLists.find((stage) => stage.briefs.length) ?? stageLists[0];
  const details = requests.find((brief) => brief.id === detailsId);

  function openBrief(brief: CreativeRequest) {
    setDetailsId(brief.id);
    setNextStatus(brief.status);
    setStatusNote('');
    setProgress(briefProgress(brief));
    setActionError('');
  }

  function clearFilters() {
    setSearch('');
    setWorkspace('');
    setStatus('');
    setStageId(undefined);
  }

  async function updateBrief(change: () => Promise<unknown>, close = false) {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      await change();
      if (close) setDetailsId(undefined);
      if (onRefresh) onRefresh();
      else setReload((value) => value + 1);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not update the brief.');
      setReload((value) => value + 1);
    } finally {
      setBusy(false);
    }
  }

  function saveStatus(event: FormEvent<HTMLFormElement>, brief: CreativeRequest) {
    event.preventDefault();
    void updateBrief(async () => {
      await creativeRequestApi.updateStatus(token, brief.id, nextStatus, statusNote.trim());
      setStatusNote('');
    });
  }

  function renderBrief(brief: CreativeRequest, card = false) {
    return (
      <li key={brief.id} className={card ? 'brief-item brief-card' : 'brief-item brief-row'}>
        <button type="button" className="brief-open" onClick={() => openBrief(brief)}>
          <span className="brief-item-main">
            <strong>{brief.title}</strong>
            <span>#{brief.id}{(isTeam || selectedProjectId == null && !selectedProjectName) && ' · ' + (card || view === 'pipeline' ? workspaceName(brief) : brief.service_type)}</span>
          </span>
          <BriefStatus status={brief.status} />
          {isTeam && <span className="brief-item-person">{brief.assigned_name || 'Unassigned'}</span>}
          <span className="brief-item-date">{deadlineLabel(brief)}</span>
          <ArrowUpRight size={17} aria-hidden="true" className="brief-item-arrow" />
        </button>
      </li>
    );
  }

  return (
    <section className="briefs" data-client={!isTeam}>
      <div className="briefs-toolbar">
        <div className="briefs-viewbar">
          <p>{filtered.length} {filtered.length === 1 ? 'brief' : 'briefs'}</p>
          {isTeam && <div className="briefs-views" role="group" aria-label="Brief view">
            {views.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>
            ))}
          </div>}
        </div>
        <div className="briefs-filters">
          <label>Search<input type="search" value={search} placeholder={isTeam ? "Brief, client, or assignee" : "Search briefs"} onChange={(event) => { setSearch(event.target.value); setStageId(undefined); }} /></label>
          {selectedProjectId == null && !selectedProjectName && (
            <label>Workspace<select value={activeWorkspace} onChange={(event) => { setWorkspace(event.target.value); setStageId(undefined); }}>
              <option value="">All workspaces</option>
              {workspaces.map(([key, group]) => <option key={key} value={key}>{group.name}</option>)}
            </select></label>
          )}
          <label>Status<select value={status} onChange={(event) => { setStatus(event.target.value); setStageId(undefined); }}>
            <option value="">All statuses</option>
            {Object.entries(briefStatusLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select></label>
        </div>
      </div>

      {loading ? <p role="status" className="briefs-empty">Loading briefs…</p>
        : loadError ? <div role="alert" className="briefs-empty"><p>{loadError}</p><button type="button" className="portal-secondary" onClick={() => setReload((value) => value + 1)}>Retry</button></div>
        : filtered.length === 0 ? (
          <div className="briefs-empty">
            <FileText size={23} aria-hidden="true" />
            <p>{query || activeWorkspace || status ? 'No briefs match your filters.' : 'No briefs yet.'}</p>
            {(query || activeWorkspace || status) && <button type="button" className="portal-secondary" onClick={clearFilters}>Clear filters</button>}
          </div>
        ) : !isTeam && (selectedProjectId != null || selectedProjectName) ? (
          <ul className="briefs-rows" aria-label="Workspace briefs">{filtered.map(brief => renderBrief(brief))}</ul>
        ) : view === 'pipeline' ? (
          <div className="briefs-pipeline">
            <div className="briefs-stages" role="group" aria-label="Pipeline stage">
              {stageLists.map((stage) => (
                <button key={stage.id} type="button" aria-pressed={stage.id === activeStage.id} onClick={() => setStageId(stage.id)}>
                  {stage.label} <span>{stage.briefs.length}</span>
                </button>
              ))}
            </div>
            {activeStage.briefs.length
              ? <ul className="briefs-rows" aria-label={`${activeStage.label} briefs`}>{activeStage.briefs.map((brief) => renderBrief(brief))}</ul>
              : <p className="briefs-empty">No briefs in {activeStage.label.toLowerCase()}.</p>}
          </div>
        ) : view === 'grid' ? (
          <ul className="briefs-grid" aria-label="Brief cards">{filtered.map((brief) => renderBrief(brief, true))}</ul>
        ) : (
          <div className="briefs-workspaces">
            {groupByWorkspace(filtered).map(([key, group]) => (
              <details className="briefs-workspace" key={key} open>
                <summary><strong>{group.name}</strong><span>{group.briefs.length}</span><ChevronDown size={17} aria-hidden="true" /></summary>
                <ul className="briefs-rows" aria-label={`${group.name} briefs`}>{group.briefs.map((brief) => renderBrief(brief))}</ul>
              </details>
            ))}
          </div>
        )}

      {details && (
        <PortalDialog title={details.title} description={isTeam || (selectedProjectId == null && !selectedProjectName) ? workspaceName(details) : ''} onDismiss={() => { if (!busy) setDetailsId(undefined); }}>
          <div className="brief-details">
            <dl className="brief-details-facts">
              <div><dt>Status</dt><dd><BriefStatus status={details.status} /></dd></div>
              {isTeam && <div><dt>Assignee</dt><dd>{details.assigned_name || 'Unassigned'}</dd></div>}
              <div><dt>Deadline</dt><dd>{deadlineLabel(details)}</dd></div>
              <div><dt>Priority</dt><dd>{details.priority || 'Normal'}</dd></div>
              <div><dt>Progress</dt><dd>{briefProgress(details)}%</dd></div>
            </dl>
            <div className="brief-details-description"><h3>Brief description</h3><p>{details.description || 'No description provided.'}</p></div>
            {actionError && <p role="alert">{actionError}</p>}
            {details.phase_id && <p>Manage this brief in Assignment workflow.</p>}
            {isAdmin && !details.phase_id && <label className="brief-details-assignee">Assign to
              <select disabled={busy} value={details.assigned_to ?? ''} onChange={(event) => {
                const assignee = event.target.value ? Number(event.target.value) : null;
                void updateBrief(async () => {
                  await creativeRequestApi.assign(token, details.id, assignee);
                  if (details.status === 'pending' || details.status === 'assigned') {
                    const updatedStatus = assignee ? 'assigned' : 'pending';
                    if (details.status !== updatedStatus) {
                      await creativeRequestApi.updateStatus(token, details.id, updatedStatus, assignee ? 'Designer assigned.' : 'Designer unassigned.');
                      setNextStatus(updatedStatus);
                    }
                  }
                });
              }}>
                <option value="">Unassigned</option>
                {details.assigned_to && !designers.some(({ id }) => id === details.assigned_to) && <option value={details.assigned_to}>{details.assigned_name || 'Current assignee'}</option>}
                {designers.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
              </select>
            </label>}
            {isTeam && !details.phase_id && <>
              <form className="brief-details-progress" onSubmit={(event) => {
                event.preventDefault();
                if (progress !== '') void updateBrief(() => creativeRequestApi.updateProgress(token, details.id, progress));
              }}>
                <label>Progress (%)<input type="number" min="0" max="100" required value={progress} onChange={(event) => setProgress(event.target.value === '' ? '' : event.target.valueAsNumber)} /></label>
                <button type="submit" className="portal-secondary" disabled={busy || progress === '' || progress === briefProgress(details)}>Save progress</button>
              </form>
              <form className="brief-details-status" onSubmit={(event) => saveStatus(event, details)}>
                <label>Change status<select value={nextStatus} onChange={(event) => setNextStatus(event.target.value as Status)}>
                  {(Object.entries(briefStatusLabels) as [Status, string][]).filter(([value]) => value !== 'rejected' || details.status === 'rejected').map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select></label>
                {nextStatus !== details.status && <label>Update note<textarea rows={3} required value={statusNote} onChange={(event) => setStatusNote(event.target.value)} /></label>}
                <button type="submit" className="portal-secondary" disabled={busy || nextStatus === details.status || !statusNote.trim()}>Save status</button>
              </form>
            </>}
            <div className="portal-dialog-actions brief-details-actions">
              {isAdmin && !details.phase_id && <button type="button" className="portal-secondary brief-danger" disabled={busy} onClick={() => {
                if (confirm(`Delete “${details.title}”?`)) void updateBrief(() => creativeRequestApi.delete(token, details.id), true);
              }}>Delete brief</button>}
              {!isTeam && details.status === 'pending' && <button type="button" className="portal-secondary brief-danger" disabled={busy} onClick={() => {
                if (confirm('Cancel this brief?')) void updateBrief(() => creativeRequestApi.updateStatus(token, details.id, 'rejected', 'Request cancelled by client.'), true);
              }}>Cancel brief</button>}
              <button type="button" className="portal-primary" disabled={busy} onClick={() => { setDetailsId(undefined); setDiscussionId(details.id); }}><MessageSquare size={16} aria-hidden="true" /> Discussion</button>
            </div>
          </div>
        </PortalDialog>
      )}

      {discussionId !== undefined && (
        <dialog ref={discussionDialog} className="brief-discussion-panel" aria-label="Brief discussions" data-lenis-prevent
          onCancel={(event) => { event.preventDefault(); setDiscussionId(undefined); }}
          onClick={(event) => { if (event.target === event.currentTarget) setDiscussionId(undefined); }}
          onWheel={(event) => event.stopPropagation()} onTouchMove={(event) => event.stopPropagation()}>
          <CreativeDiscussionHub token={token} user={user} initialRequestId={discussionId} onClose={() => setDiscussionId(undefined)} />
        </dialog>
      )}
    </section>
  );
}
