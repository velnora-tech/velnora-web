'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Plus, RefreshCw } from 'lucide-react';
import { authApi, hrApi, type NewStaffRole, type User } from '@/lib/api';
import { PortalDialog } from '@/components/PortalShell';
import { workspaceRoleLabel } from '@/lib/workspace';

const blankMember = { name: '', email: '', password: '', role: 'employee' as NewStaffRole };

interface TeamTabProps {
  token: string;
  manageTeam?: boolean;
  canAssignManagementRoles?: boolean;
}

export default function TeamTab({ token, manageTeam = false, canAssignManagementRoles = false }: TeamTabProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [group, setGroup] = useState<'team' | 'clients'>('team');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState<typeof blankMember | null>(null);
  const [removing, setRemoving] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState('');

  const load = useCallback((signal?: AbortSignal) =>
    (manageTeam ? hrApi.listTeam(token, signal) : authApi.listUsers(token, signal))
      .then((records) => { if (!signal?.aborted) setUsers(records ?? []); })
      .catch((err) => { if (!signal?.aborted) setError(err instanceof Error ? err.message : 'Could not load the directory.'); })
      .finally(() => { if (!signal?.aborted) setLoading(false); }), [manageTeam, token]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  function refresh() {
    setLoading(true);
    setError('');
    return load();
  }

  const q = search.trim().toLowerCase();
  const records = users.filter((user) => {
    const inGroup = group === 'clients' ? user.role === 'client' : ['admin', 'hr', 'team', 'employee'].includes(user.role);
    return inGroup && [user.name, user.email, user.client_code, workspaceRoleLabel(user.role)].some((value) => value?.toLowerCase().includes(q));
  });

  async function save(change: () => Promise<unknown>, message: string) {
    if (busy) return;
    setBusy(true);
    setDialogError('');
    try {
      await change();
      setForm(null);
      setRemoving(null);
      setNotice(message);
      await refresh();
    } catch (err) {
      setDialogError(err instanceof Error ? err.message : 'Could not update the roster.');
    } finally {
      setBusy(false);
    }
  }

  function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (manageTeam && form) void save(() => hrApi.createTeamMember(token, form), 'Team member added.');
  }

  return (
    <section className="portal-tab-panel portal-surface" aria-label="Account directory">
      <div className="portal-directory-toolbar">
        <div className="portal-case-categories" role="group" aria-label="Account type">
          {manageTeam ? <h2 className="portal-subheading">Staff directory</h2> : (
            <>
              <button type="button" className="portal-filter-chip" aria-pressed={group === 'team'} onClick={() => setGroup('team')}>Team</button>
              <button type="button" className="portal-filter-chip" aria-pressed={group === 'clients'} onClick={() => setGroup('clients')}>Clients</button>
            </>
          )}
        </div>
        <div className="portal-page-actions">
          <button type="button" className="portal-icon-button" aria-label="Refresh directory" disabled={loading || busy} onClick={refresh}><RefreshCw size={17} aria-hidden="true" /></button>
          {manageTeam ? (
            <button type="button" className="portal-primary" disabled={busy} onClick={() => { setDialogError(''); setForm(blankMember); }}><Plus size={17} aria-hidden="true" /> Add team member</button>
          ) : group === 'team' && (
            <Link className="portal-secondary" href="/hr?view=team">Manage in HR <ArrowUpRight size={17} aria-hidden="true" /></Link>
          )}
        </div>
      </div>
      <div className="portal-directory-toolbar">
        <input type="search" className="portal-field" aria-label="Search directory" placeholder="Search names or emails" value={search} onChange={(event) => setSearch(event.target.value)} />
        {!loading && !error && <p>{records.length} {records.length === 1 ? 'account' : 'accounts'}</p>}
      </div>
      {notice && <p className="portal-inset" role="status">{notice}</p>}
      {loading ? <p role="status">Loading directory…</p> : error ? <p role="alert">{error}</p> : records.length ? (
        <ul className="portal-directory-list">
          {records.map((user) => (
            <li key={user.id}>
              <div className="portal-directory-person">
                <strong>{user.name || user.email}</strong>
                <span>{user.email}</span>
                {user.client_code && <span>{user.client_code}</span>}
              </div>
              <span className="portal-case-category">{workspaceRoleLabel(user.role)}</span>
              {manageTeam && ['employee', 'team'].includes(user.role) && (
                <button type="button" className="portal-secondary" disabled={busy} aria-label={`Remove ${user.name || user.email}`} onClick={() => { setDialogError(''); setRemoving(user); }}>Remove</button>
              )}
            </li>
          ))}
        </ul>
      ) : <p className="portal-hr-empty">No matching accounts.</p>}
      {manageTeam && form && (
        <PortalDialog title="Add team member" description="Create an account for a new staff member." onDismiss={() => { if (!busy) setForm(null); }}>
          <form className="portal-form" onSubmit={addMember}>
            {dialogError && <p className="portal-inset" role="alert">{dialogError}</p>}
            <label>Full name<input autoFocus required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label>Email address<input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label>Password<input type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
            <label>Role
              <select value={form.role} aria-describedby={canAssignManagementRoles ? undefined : 'staff-role-access'} onChange={(event) => setForm({ ...form, role: event.target.value as NewStaffRole })}>
                <option value="hr" disabled={!canAssignManagementRoles}>HR</option>
                <option value="employee">Employee</option>
              </select>
            </label>
            {!canAssignManagementRoles && <p id="staff-role-access" className="portal-hr-empty">Only an Admin can assign the Admin or HR role.</p>}
            <div className="portal-dialog-actions">
              <button type="button" className="portal-secondary" disabled={busy} onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="portal-primary" disabled={busy}>{busy ? 'Adding…' : 'Add team member'}</button>
            </div>
          </form>
        </PortalDialog>
      )}
      {manageTeam && removing && (
        <PortalDialog title="Remove team member?" description={`${removing.name || removing.email} will lose portal access. Their attendance and leave records will be retained.`} onDismiss={() => { if (!busy) setRemoving(null); }}>
          {dialogError && <p className="portal-inset" role="alert">{dialogError}</p>}
          <div className="portal-dialog-actions">
            <button type="button" className="portal-secondary" disabled={busy} onClick={() => setRemoving(null)}>Cancel</button>
            <button type="button" className="portal-primary portal-danger" disabled={busy} onClick={() => save(() => hrApi.removeTeamMember(token, removing.id), 'Team member removed.')}>{busy ? 'Removing…' : 'Remove access'}</button>
          </div>
        </PortalDialog>
      )}
    </section>
  );
}
