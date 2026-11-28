'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, RefreshCw } from 'lucide-react';
import { creativeRequestApi, staffWorkflowApi, type CreativeRequest, type CreativeRequestReference, type User, type WorkflowBrief } from '@/lib/api';
import { BriefDiscussion } from './CreativeDiscussionHub';
import { PortalDialog } from './PortalShell';
import { isInBranch, StaffTree } from './StaffStructure';
import './staff-workflow.css';

type WorkflowProject = { id: number; name: string; requirements: string; client_id?: number | null };

export default function AssignmentWorkflow({ token, user, onChange, projects, clientBriefs, isSearching }: {
  token: string;
  user: User;
  onChange?: () => void;
  projects?: WorkflowProject[];
  clientBriefs?: CreativeRequest[];
  isSearching?: boolean;
}) {
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ projectId: '', title: '', description: '' });
  const eligibleProjects = projects?.filter(project => project.client_id);
  const [queue, setQueue] = useState<WorkflowBrief[]>();
  const [team, setTeam] = useState<Awaited<ReturnType<typeof staffWorkflowApi.team>>>();
  const [opened, setOpened] = useState<CreativeRequest>();
  const [downloadError, setDownloadError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const client = user.role === 'client';
  const admin = user.role === 'admin';
  const canUpdate = Number(user.id) > 0;
  const load = useCallback(async () => {
    const [items, staff] = await Promise.all([staffWorkflowApi.queue(token), client ? undefined : staffWorkflowApi.team(token)]);
    setQueue(items);
    setTeam(staff);
  }, [token, client]);
  useEffect(() => { void load().catch((failure: Error) => setError(failure.message)); }, [load]);

  async function change(brief: WorkflowBrief, action: Parameters<typeof staffWorkflowApi.transition>[2], values?: Parameters<typeof staffWorkflowApi.transition>[3]) {
    setBusy(true);
    setError('');
    try {
      await staffWorkflowApi.transition(token, brief, action, values);
      onChange?.();
      await load();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not update this assignment.');
    } finally {
      setBusy(false);
    }
  }

  async function createProjectBrief(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await staffWorkflowApi.createProjectBrief(token, Number(draft.projectId), {
        title: draft.title.trim(),
        description: draft.description.trim(),
      });
      setCreating(false);
      onChange?.();
      await load();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not create the brief.');
    } finally {
      setBusy(false);
    }
  }

  async function openBrief(id: number) {
    setDownloadError('');
    try {
      const brief = await creativeRequestApi.get(token, id);
      setOpened(brief);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not open this brief.');
    }
  }

  async function downloadReference(file: CreativeRequestReference) {
    setDownloadError('');
    try {
      const blob = await creativeRequestApi.downloadReference(token, file.creative_request_id, file.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) {
      setDownloadError(failure instanceof Error ? failure.message : 'Could not download this reference.');
    }
  }

  const assignmentsById = new Map(queue?.map(brief => [brief.id, brief]));
  const visibleQueue = client && clientBriefs && queue ? clientBriefs.map(brief =>
    assignmentsById.get(brief.id) ?? {
      id: brief.id,
      title: brief.title,
      description: brief.description,
      status: brief.status,
      phase_id: null,
      phase: '',
      owner_id: null,
      assigned_to: brief.assigned_to,
      progress: brief.progress ?? 0,
      design_approved: false,
      design_review_round: 0,
      role_id: null,
      collaborators: [],
    }
  ) : queue;
  return <section className={client ? "portal-surface staff-panel staff-workflow client-workflow" : "portal-surface staff-panel staff-workflow"}>
    <div className="staff-toolbar">
      <h2>{client ? 'Assignment progress' : 'Assignment workflow'}</h2>
      <div className="staff-actions">
        {admin && canUpdate && eligibleProjects && eligibleProjects.length > 0 && (
          <button type="button" className="portal-primary" disabled={busy} onClick={() => {
            setDraft({ projectId: '', title: '', description: '' });
            setError('');
            setCreating(true);
          }}>Create brief from project</button>
        )}
        <button type="button" className={client ? 'portal-icon-button' : 'portal-secondary'} disabled={busy}
          aria-label={client ? 'Refresh assignment progress' : undefined} title={client ? 'Refresh assignment progress' : undefined}
          onClick={() => void load().catch((failure: Error) => setError(failure.message))}>
          {client ? <RefreshCw size={17} aria-hidden="true" /> : 'Refresh'}
        </button>
      </div>
    </div>
    {error && !creating && <p role="alert">{error}</p>}
    {creating && (
      <PortalDialog className="staff-workflow-dialog" title="Create brief from project" description="Review the requirements before sharing this brief with the linked client." onDismiss={() => { if (!busy) setCreating(false); }}>
        <form className="portal-form" onSubmit={createProjectBrief}>
          <label>Project
            <select required value={draft.projectId} onChange={event => {
              const project = eligibleProjects?.find(item => String(item.id) === event.target.value);
              setDraft({ projectId: event.target.value, title: project?.name ?? '', description: project?.requirements ?? '' });
            }}>
              <option value="">Choose a project</option>
              {eligibleProjects?.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </label>
          <label>Brief title<input required value={draft.title} onChange={event => setDraft(current => ({ ...current, title: event.target.value }))} /></label>
          <label>Client-facing requirements<textarea required rows={6} value={draft.description} onChange={event => setDraft(current => ({ ...current, description: event.target.value }))} /></label>
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="portal-primary" disabled={busy}>Create brief</button>
        </form>
      </PortalDialog>
    )}
    {!canUpdate && <p>Sign in with a staff account to record assignment updates.</p>}
    {!admin && !client && team && team.staff.length > 1 && <details><summary>My reporting team</summary><StaffTree staff={team.staff} /></details>}
    {!queue && !error && <p role="status">Loading assignments…</p>}
    {visibleQueue?.length === 0 && <p>{isSearching ? 'No assignments match your search.' : admin && projects && !eligibleProjects?.length ? 'Link a client to a project to create its first brief.' : client ? 'No assignments in this workspace yet.' : 'No workflow assignments yet.'}</p>}
    <ul className="staff-assignments">{visibleQueue?.map((brief) => {
      const owns = !client && (team?.can_manage || brief.owner_id === Number(user.id));
      const active = brief.status !== 'completed';
      const design = brief.phase_id === 2;
      const assignedIds = [brief.assigned_to, ...brief.collaborators];
      const candidates = brief.owner_id == null ? [] : (team?.staff ?? []).filter((person) =>
        isInBranch(team?.staff ?? [], person, brief.owner_id!) &&
        (brief.role_id == null || person.id === brief.owner_id || person.qualifications.includes(brief.role_id)));
      return <li key={brief.id} className="staff-assignment">
        <div className="staff-toolbar">
          <div><small>{brief.phase || (brief.status === 'rejected' ? 'Closed' : brief.status === 'completed' ? 'Completed' : 'Intake pending')} · #{brief.id}</small><h3>{brief.title}</h3></div>
          <span className={client ? 'client-workflow-progress-label' : undefined}>{active ? brief.progress + '%' : 'Delivered'}</span>
        </div>
        {client && active && <progress className="client-workflow-progress" max={100} value={brief.progress} aria-label={brief.title + ' progress'} />}
        {!client && brief.description && brief.description.trim() !== brief.title.trim() && <p>{brief.description}</p>}
        {!client && brief.assigned_to && <p>Assigned to {assignedIds.map((id) => team?.staff.find((person) => person.id === id)?.name ?? 'a team member').join(', ')}</p>}
        {design && brief.status === 'review' && <p>{brief.design_approved ? 'Design approved by client.' : 'Waiting for final client approval.'}</p>}
        <div className="staff-actions">
          <button type="button" className="portal-secondary" onClick={() => void openBrief(brief.id)}>{client && <MessageSquare size={16} aria-hidden="true" />}{client ? 'Open discussion' : 'Open brief'}</button>
          {canUpdate && admin && !brief.phase_id && <button type="button" className="portal-primary" disabled={busy} onClick={() => void change(brief, 'start')}>Start intake</button>}
          {owns && active && design && brief.status === 'designing' && <button type="button" className="portal-primary" disabled={busy} onClick={() => void change(brief, 'submit-design')}>Request client approval</button>}
          {client && design && brief.status === 'review' && !brief.design_approved && <>
            <button type="button" className="portal-primary" disabled={busy} onClick={() => void change(brief, 'approve-design')}>Approve design</button>
            <button type="button" className="portal-secondary" disabled={busy} onClick={() => void change(brief, 'revise-design')}>Request changes</button>
          </>}
          {owns && active && brief.phase_id && (!design || brief.design_approved) && <button type="button" className="portal-primary" disabled={busy} onClick={() => void change(brief, 'advance')}>
            {brief.phase_id === 5 ? 'Complete delivery' : 'Complete phase & hand off'}
          </button>}
        </div>
        {canUpdate && active && brief.phase_id && (owns || (admin && brief.role_id == null)) && candidates.length > 0 && <form key={'assign:' + assignedIds.join(',')} className="portal-form"
          onSubmit={(event) => {
            event.preventDefault();
            const assigned = new FormData(event.currentTarget).getAll('assignee').map(Number);
            if (assigned.length) void change(brief, 'assign', { assignee_ids: assigned });
            else setError('Select at least one team member.');
          }}>
          <details><summary>Staff this phase</summary>
            <fieldset className="staff-checklist"><legend>Select one or more qualified team members</legend>
              {candidates.map((person) => <label key={person.id} className="staff-checkbox">
                <input type="checkbox" name="assignee" value={person.id} defaultChecked={assignedIds.includes(person.id)} />
                {person.name}{person.title ? ` · ${person.title}` : ''}
              </label>)}
            </fieldset>
            <button className="portal-secondary" disabled={busy}>Save assignees</button>
          </details>
        </form>}
        {canUpdate && !client && active && brief.phase_id && (admin || owns || assignedIds.includes(Number(user.id))) && <form key={'progress:' + brief.progress} className="portal-form staff-inline"
          onSubmit={(event) => {
            event.preventDefault();
            void change(brief, 'progress', { progress: Number(new FormData(event.currentTarget).get('progress')) });
          }}>
          <label>Phase progress (%)<input name="progress" type="number" min={0} max={100} required defaultValue={brief.progress} /></label>
          <button className="portal-secondary" disabled={busy}>Save progress</button>
        </form>}
      </li>;
    })}</ul>
    {opened && <PortalDialog className="staff-workflow-dialog staff-discussion-dialog" title={opened.title} description="" onDismiss={() => setOpened(undefined)}>
      <div className="staff-discussion-details">
        {(opened.description?.trim() !== opened.title.trim() && Boolean(opened.description) || opened.expected_deliverables ||
          opened.brand_guidelines || opened.reference_links || Boolean(opened.references?.length)) && (
          <details>
            <summary>Brief details</summary>
            <dl className="staff-brief-data">
              {opened.description && opened.description.trim() !== opened.title.trim() && <div><dt>Requirements</dt><dd>{opened.description}</dd></div>}
              {opened.expected_deliverables && <div><dt>Deliverables</dt><dd>{opened.expected_deliverables}</dd></div>}
              {opened.brand_guidelines && <div><dt>Brand guidelines</dt><dd>{opened.brand_guidelines}</dd></div>}
              {opened.reference_links && <div><dt>Reference links</dt><dd>{opened.reference_links}</dd></div>}
            </dl>
            {Boolean(opened.references?.length) && <ul>{opened.references?.map(file => <li key={file.id}>
              <button type="button" className="portal-secondary" onClick={() => void downloadReference(file)}>{file.filename}</button>
            </li>)}</ul>}
            {downloadError && <p role="alert">{downloadError}</p>}
          </details>
        )}
      </div>
      <BriefDiscussion brief={opened} token={token} user={user} />
    </PortalDialog>}
  </section>;
}
