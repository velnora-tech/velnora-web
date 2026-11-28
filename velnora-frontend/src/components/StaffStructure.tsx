'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, GitBranch, ShieldCheck } from 'lucide-react';
import { staffWorkflowApi, type StaffNode } from '@/lib/api';
import './staff-workflow.css';

export function isInBranch(staff: StaffNode[], member: StaffNode, ancestor: number) {
  const seen = new Set<number>();
  let current: StaffNode | undefined = member;
  while (current && !seen.has(current.id)) {
    if (current.id === ancestor) return true;
    seen.add(current.id);
    current = staff.find(({ id }) => id === current?.manager_id);
  }
  return false;
}

export function StaffTree({ staff, onSelect, superAdminID, selected }: {
  staff: StaffNode[];
  onSelect?: (id: number) => void;
  superAdminID?: number;
  selected?: number;
}) {
  const known = new Set(staff.map(({ id }) => id));
  const children = new Map<number | null, StaffNode[]>();
  for (const member of staff) {
    const parent = member.manager_id && known.has(member.manager_id) ? member.manager_id : null;
    const branch = children.get(parent);
    if (branch) branch.push(member);
    else children.set(parent, [member]);
  }
  function branch(parent: number | null) {
    const nodes = children.get(parent);
    if (!nodes?.length) return null;
    return <ul>{nodes.map((member) => {
      const isOwner = member.id === superAdminID;
      const reports = children.get(member.id)?.length ?? 0;
      const initials = member.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('');
      const name = <>
        <span className="staff-initials" aria-hidden="true">{initials}</span>
        <span className="staff-node-info"><strong>{member.name}</strong><small>{member.title || (member.role === 'hr' ? 'HR' : member.role)}</small></span>
        {isOwner && <span className="staff-chip"><ShieldCheck size={14} aria-hidden="true" /> Super admin</span>}
        {reports > 0 && <small className="staff-reports">{reports} direct {reports === 1 ? 'report' : 'reports'}</small>}
      </>;
      return <li key={member.id}>
        {onSelect ? <button type="button" className="staff-node" aria-pressed={selected === member.id} onClick={() => onSelect(member.id)}>{name}<ArrowUpRight className="staff-node-arrow" size={16} aria-hidden="true" /></button> : <div className="staff-node">{name}</div>}
        {branch(member.id)}
      </li>;
    })}</ul>;
  }
  return <div className="staff-tree">{branch(null)}</div>;
}

export default function StaffStructure({ token }: { token: string }) {
  const [structure, setStructure] = useState<Awaited<ReturnType<typeof staffWorkflowApi.structure>>>();
  const [selected, setSelected] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const load = useCallback(async () => setStructure(await staffWorkflowApi.structure(token)), [token]);
  useEffect(() => { void load().catch((error: Error) => setFeedback(error.message)); }, [load]);

  async function save(event: FormEvent<HTMLFormElement>, action: (data: FormData) => Promise<unknown>) {
    event.preventDefault();
    setBusy(true);
    setFeedback('');
    try {
      await action(new FormData(event.currentTarget));
      await load();
      setFeedback('Changes saved.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Could not save changes.');
    } finally {
      setBusy(false);
    }
  }

  if (!structure) return <p role="status">{feedback || 'Loading staff structure…'}</p>;
  const { staff, phases, roles, can_manage, super_admin_id, viewer_id } = structure;
  const viewer = staff.find(({ id }) => id === viewer_id);
  const ledRoles = roles.filter(({ lead_id }) => lead_id === viewer_id);
  const candidates = staff.filter((person) =>
    (person.role === 'employee' || person.role === 'team') &&
    (person.manager_id === null || person.manager_id === viewer_id) &&
    viewer && !isInBranch(staff, viewer, person.id) &&
    ledRoles.some(({ id }) => person.qualifications.includes(id)));
  const member = staff.find(({ id }) => id === selected);
  const configured = phases.filter((phase) => staff.some(({ id }) => id === phase.owner_id)).length;
  return <div className="staff-workflow">
    {feedback && <p role="status">{feedback}</p>}
    {!can_manage && <section className="portal-surface staff-panel">
      <div className="staff-heading"><h2>My team</h2>
        <p>{ledRoles.length ? ledRoles.map(({ title }) => title).join(' · ') : 'Ask the super admin to appoint you as a role lead to select your team.'}</p>
      </div>
      {ledRoles.length > 0 && (candidates.length ? <form className="portal-form"
        key={candidates.map(({ id, manager_id }) => id + ':' + manager_id).join(',')}
        onSubmit={(event) => void save(event, (data) => staffWorkflowApi.saveMyTeam(token, data.getAll('employee').map(Number)))}>
        <fieldset className="staff-checklist"><legend>Choose qualified employees to report to you</legend>
          {candidates.map((person) => <label key={person.id} className="staff-checkbox">
            <input type="checkbox" name="employee" value={person.id} defaultChecked={person.manager_id === viewer_id} />
            {person.name}{person.title ? ' · ' + person.title : ''}
          </label>)}
        </fieldset>
        <button className="portal-primary" disabled={busy}>Save my team</button>
      </form> : <p>No qualified employees are available. The super admin sets qualifications and can move employees between managers.</p>)}
    </section>}
    {can_manage && <>
    <section className="portal-surface staff-panel">
      <div className="staff-toolbar staff-heading">
        <div><h2><GitBranch size={20} aria-hidden="true" /> Reporting structure</h2>
        <p>{can_manage ? 'Select a card to edit the person’s title or manager.' : 'The super admin manages the organization-wide reporting structure.'}</p></div>
        <span className="staff-chip">{staff.length} staff · {can_manage ? 'Editing enabled' : 'View access'}</span>
      </div>
      <StaffTree staff={staff} onSelect={can_manage ? setSelected : undefined} superAdminID={super_admin_id} selected={selected} />
      {can_manage && member && <form key={member.id + ':' + member.manager_id + ':' + member.title + ':' + member.role + ':' + member.qualifications.join(',')} className="portal-form staff-editor"
        onSubmit={(event) => void save(event, (data) => staffWorkflowApi.saveStaff(token, member.id, {
          title: String(data.get('title') ?? ''), manager_id: Number(data.get('manager')) || null, make_admin: data.has('admin'),
          qualifications: data.getAll('qualification').map(Number),
        }))}>
        <header className="staff-editor-heading">
          <h3>Edit {member.name}</h3>
          <p>Set their position, manager, and qualifications for assignment staffing.</p>
        </header>
        <div className="portal-form-row">
          <label>Position<select name="title" defaultValue={member.title}>
            <option value="">No position assigned</option>
            {member.title && !roles.some(({ title }) => title === member.title) && <option>{member.title}</option>}
            {roles.map((role) => <option key={role.id}>{role.title}</option>)}
          </select></label>
          <label>Reports to<select name="manager" defaultValue={member.manager_id ?? ''}>
            <option value="">Top level</option>
            {staff.filter((candidate) => !isInBranch(staff, candidate, member.id)).map((candidate) =>
              <option key={candidate.id} value={candidate.id}>{candidate.name}{candidate.title ? ' · ' + candidate.title : ''}</option>
            )}
          </select></label>
        </div>
        <fieldset className="staff-checklist"><legend>Qualified for</legend>
          {roles.map((role) => <label key={role.id} className="staff-checkbox">
            <input type="checkbox" name="qualification" value={role.id} defaultChecked={member.qualifications.includes(role.id)} />{role.title}
          </label>)}
        </fieldset>
        {member.role !== 'admin' && <div className="staff-editor-access">
          <label className="staff-checkbox"><input type="checkbox" name="admin" /> Grant admin access</label>
          <p>Grants access to the admin console.</p>
        </div>}
        <div className="staff-editor-actions">
          <button type="button" className="portal-secondary" disabled={busy} onClick={() => setSelected(undefined)}>Close editor</button>
          <button type="submit" className="portal-primary" disabled={busy}>Save staff member</button>
        </div>
      </form>}
    </section>
    <section className="portal-surface staff-panel">
      <div className="staff-heading"><h2>Role catalog</h2><p>Role leads staff the phases assigned to their roles. Admin access to the agency is managed separately.</p></div>
      <ul className="staff-phase-list">
        {[...roles, ...(can_manage ? [{ id: 0, title: '', lead_id: null }] : [])].map((role) => <li key={role.id}>
          {can_manage ? <form key={role.title + ':' + role.lead_id} className="portal-form"
            onSubmit={(event) => void save(event, (data) => staffWorkflowApi.saveRole(token, {
              id: role.id, title: String(data.get('title')), lead_id: Number(data.get('lead')) || null,
            }))}>
            <label>Role title<input required name="title" defaultValue={role.title} maxLength={160} /></label>
            <label>Role lead<select name="lead" defaultValue={role.lead_id ?? ''}>
              <option value="">Unassigned</option>
              {staff.filter((person) => person.id > 0 && person.role !== 'hr').map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select></label>
            <button className="portal-secondary" disabled={busy}>{role.id ? 'Save role' : 'Add role'}</button>
          </form> : <><strong>{role.title}</strong><span>{staff.find(({ id }) => id === role.lead_id)?.name ?? 'Unassigned'}</span></>}
        </li>)}
      </ul>
    </section>
    <section className="portal-surface staff-panel">
      <div className="staff-toolbar staff-heading">
        <div><h2>Assignment phase owners</h2><p>Each phase hands the brief to the next phase’s owner.</p></div>
        <span className="staff-chip">{configured} of {phases.length} assigned</span>
      </div>
      <ol className="staff-phase-list">{phases.map((phase) => <li key={phase.id}>
        <div className="staff-phase-heading"><span className="staff-initials">{String(phase.id).padStart(2, '0')}</span><strong>{phase.label}</strong></div>
        {can_manage ? <form key={phase.role_id} className="portal-form staff-inline"
          onSubmit={(event) => void save(event, (data) => staffWorkflowApi.savePhase(token, phase.id, Number(data.get('role')) || null))}>
          <label><span className="sr-only">{phase.label} role</span><select required name="role" defaultValue={phase.role_id ?? ''}>
            <option value="">{phase.owner_id ? 'Existing owner' : 'Unassigned'}</option>
            {roles.map((role) => <option key={role.id} value={role.id}>{role.title}</option>)}
          </select></label>
          <button className="portal-secondary" disabled={busy}>Save role</button>
        </form> : <span>{roles.find(({ id }) => id === phase.role_id)?.title}</span>}
        <span className="staff-phase-owner">{staff.find(({ id }) => id === phase.owner_id)?.name ?? 'Unassigned'}</span>
      </li>)}</ol>
    </section>
    </>}
  </div>;
}
