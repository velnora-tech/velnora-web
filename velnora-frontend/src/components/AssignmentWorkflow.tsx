'use client';

import { useCallback, useEffect, useState } from 'react';
import { creativeRequestApi, staffWorkflowApi, type CreativeRequest, type CreativeRequestHistory, type CreativeRequestReference, type User, type WorkflowBrief } from '@/lib/api';
import CreativeDiscussionHub from './CreativeDiscussionHub';
import { PortalDialog } from './PortalShell';
import { isInBranch, StaffTree } from './StaffStructure';
import './staff-workflow.css';

export default function AssignmentWorkflow({ token, user, onChange }: { token: string; user: User; onChange?: () => void }) {
  const [queue, setQueue] = useState<WorkflowBrief[]>();
  const [team, setTeam] = useState<Awaited<ReturnType<typeof staffWorkflowApi.team>>>();
  const [opened, setOpened] = useState<CreativeRequest>();
  const [history, setHistory] = useState<CreativeRequestHistory[]>([]);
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

  async function openBrief(id: number) {
    setDownloadError('');
    try {
      const [brief, events] = await Promise.all([creativeRequestApi.get(token, id), creativeRequestApi.getHistory(token, id)]);
      setHistory(events ?? []);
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

  if (client && queue?.length === 0) return null;
  return <section className="portal-surface staff-panel staff-workflow">
    <div className="staff-toolbar">
      <h2>{client ? 'Assignment progress' : 'Assignment workflow'}</h2>
      <button type="button" className="portal-secondary" disabled={busy} onClick={() => void load().catch((failure: Error) => setError(failure.message))}>Refresh</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {!canUpdate && <p>Sign in with a staff account to record assignment updates.</p>}
    {!admin && !client && team && team.staff.length > 1 && <details><summary>My reporting team</summary><StaffTree staff={team.staff} /></details>}
    {!queue && !error && <p role="status">Loading assignments…</p>}
    {queue?.length === 0 && <p>No workflow assignments yet.</p>}
    <ul className="staff-assignments">{queue?.map((brief) => {
      const owns = !client && (team?.can_manage || brief.owner_id === Number(user.id));
      const active = brief.status !== 'completed';
      const design = brief.phase_id === 2;
      const assignedIds = [brief.assigned_to, ...brief.collaborators];
      const candidates = brief.owner_id == null ? [] : (team?.staff ?? []).filter((person) =>
        isInBranch(team?.staff ?? [], person, brief.owner_id!) &&
        (brief.role_id == null || person.id === brief.owner_id || person.qualifications.includes(brief.role_id)));
      return <li key={brief.id} className="staff-assignment">
        <div className="staff-toolbar">
          <div><small>{brief.phase || 'Ready for intake'} · #{brief.id}</small><h3>{brief.title}</h3></div>
          <span>{active ? brief.progress + '%' : 'Delivered'}</span>
        </div>
        {brief.description && <p>{brief.description}</p>}
        {!client && brief.assigned_to && <p>Assigned to {assignedIds.map((id) => team?.staff.find((person) => person.id === id)?.name ?? 'a team member').join(', ')}</p>}
        {design && brief.status === 'review' && <p>{brief.design_approved ? 'Design approved by client.' : 'Waiting for final client approval.'}</p>}
        <div className="staff-actions">
          <button type="button" className="portal-secondary" onClick={() => void openBrief(brief.id)}>Open brief</button>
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
    {opened && <PortalDialog title={opened.title} description={opened.description} onDismiss={() => setOpened(undefined)}>
      <dl className="staff-brief-data">
        {opened.expected_deliverables && <div><dt>Deliverables</dt><dd>{opened.expected_deliverables}</dd></div>}
        {opened.brand_guidelines && <div><dt>Brand guidelines</dt><dd>{opened.brand_guidelines}</dd></div>}
        {opened.reference_links && <div><dt>Reference links</dt><dd>{opened.reference_links}</dd></div>}
      </dl>
      {Boolean(opened.references?.length) && <ul>{opened.references?.map((file) => <li key={file.id}>
        <button type="button" className="portal-secondary" onClick={() => void downloadReference(file)}>{file.filename}</button>
      </li>)}</ul>}
      {downloadError && <p role="alert">{downloadError}</p>}
      {history.length > 0 && <details><summary>Assignment history</summary><ol>{history.map((event) => <li key={event.id}>
        {event.notes || event.status}{event.changed_by_name && ' · ' + event.changed_by_name}
      </li>)}</ol></details>}
      <CreativeDiscussionHub token={token} user={user} initialRequestId={opened.id} />
    </PortalDialog>}
  </section>;
}
