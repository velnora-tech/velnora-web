'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ClipboardList, Clock, RefreshCw, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import PortalShell, { PortalPageHeading, type PortalSection } from '@/components/PortalShell';
import PersonalAttendance from '@/components/PersonalAttendance';
import TeamAttendance from '@/components/TeamAttendance';
import TeamTab from '@/components/TeamTab';
import { authApi, hrApi, type LeaveDecision, type LeaveRecord, type User } from '@/lib/api';
import { workspaceForRole } from '@/lib/workspace';

type Section = 'team-attendance' | 'review' | 'team-members' | 'personal';

const managerSections: readonly PortalSection<Section>[] = [
  { id: 'team-attendance', label: 'Team attendance', group: 'Team management', icon: Clock, description: 'See who marked attendance, when they clocked in, and who hasn’t checked in.' },
  { id: 'review', label: 'Team leave', group: 'Team management', icon: ClipboardList, description: 'Review and decide on leave requests from the team.' },
  { id: 'team-members', label: 'Team members', group: 'Team management', icon: Users, description: 'Add staff accounts or remove portal access for departing team members.' },
  { id: 'personal', label: 'My attendance & leave', group: 'Personal', icon: Clock, description: 'Manage your own shifts and leave requests.' },
];

const dateRange = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

function TeamLeave({ token }: { token: string }) {
  const [records, setRecords] = useState<LeaveRecord[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([hrApi.listTeam(token, signal), hrApi.leave(token, true, signal)]).then(([members, requests]) => {
      if (!signal.aborted) { setStaff(members ?? []); setRecords(requests ?? []); }
    }).catch((failure) => {
      if (!signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not load leave requests.');
    }).finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, revision]);

  function refresh() {
    setLoading(true);
    setError('');
    setRevision((value) => value + 1);
  }

  async function review(id: number, status: LeaveDecision) {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await hrApi.reviewLeave(token, id, status);
      refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not update the leave request.');
    } finally {
      setSaving(false);
    }
  }

  const staffNames = new Map(staff.map((member) => [member.id, member.name]));

  return (
    <section className="portal-tab-panel portal-surface" aria-label="Team leave requests">
      <div className="portal-hr-shift">
        <h2 className="portal-subheading">Leave requests</h2>
        <button type="button" className="portal-icon-button" disabled={loading || saving} onClick={refresh} aria-label="Refresh team leave"><RefreshCw size={16} aria-hidden="true" /></button>
      </div>
      {error && <p className="portal-inset" role="alert">{error}</p>}
      {loading ? <p className="portal-hr-empty" role="status">Loading leave requests…</p> : records.length === 0 ? (
        !error && <p className="portal-hr-empty">No leave requests yet.</p>
      ) : (
        <ul className="portal-list-scroll portal-hr-requests custom-scrollbar" data-lenis-prevent tabIndex={0} aria-label="Scroll team leave requests">
          {records.map((item) => (
            <li className="portal-hr-request" key={item.id}>
              <div className="portal-hr-shift">
                <div>
                  <h3 className="portal-subheading">{staffNames.get(item.user_id) || 'Staff member #' + item.user_id}</h3>
                  <p>{item.leave_type} · {dateRange.formatRange(new Date(item.start_date), new Date(item.end_date))}</p>
                </div>
                <span className="portal-case-category portal-hr-status" data-status={item.status}>{item.status}</span>
              </div>
              <p>{item.reason}</p>
              {item.status === 'pending' && (
                <div className="portal-page-actions">
                  <button type="button" className="portal-secondary" disabled={saving} onClick={() => review(item.id, 'rejected')}>Reject</button>
                  <button type="button" className="portal-primary" disabled={saving} onClick={() => review(item.id, 'approved')}>Approve</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function HRPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ token: string; user: User } | null>(null);
  const [active, setActive] = useState<Section>('team-attendance');

  useEffect(() => {
    const token = localStorage.getItem('velnora_token');
    if (!token) { router.replace('/login'); return; }
    let cancelled = false;
    authApi.me(token).then((user) => {
      if (cancelled) return;
      if (user.role === 'employee' || user.role === 'team') {
        router.replace('/employee?view=attendance');
        return;
      }
      if (user.role !== 'admin' && user.role !== 'hr') {
        router.replace(workspaceForRole(user.role));
        return;
      }
      const view = new URLSearchParams(window.location.search).get('view');
      if (view === 'team') setActive('team-members');
      setSession({ token, user });
    }).catch(() => { if (!cancelled) router.replace('/login'); });
    return () => { cancelled = true; };
  }, [router]);

  if (!session) return <div className="portal-loading" role="status">Loading HR workspace…</div>;
  const { token, user } = session;
  const sections = user.id > 0 ? managerSections : managerSections.filter((item) => item.id !== 'personal');
  const section = sections.find((item) => item.id === active) ?? sections[0];

  return (
    <PortalShell label="HR workspace" sections={sections} active={active}
      onSelect={(item) => { setActive(item); window.scrollTo({ top: 0, behavior: 'instant' }); }} userName={user.name}
      workspaceLink={user.role === 'admin' ? { href: '/admin', label: 'Admin console', icon: ArrowLeft } : undefined}
      onSignOut={() => { localStorage.removeItem('velnora_token'); localStorage.removeItem('velnora_user'); router.replace('/login'); }}>
      <main id="portal-main" className="portal-content" tabIndex={-1}>
        <PortalPageHeading title={section.label} description={section.description} />
        {active === 'team-attendance' && <TeamAttendance token={token} />}
        {active === 'review' && <TeamLeave token={token} />}
        {active === 'team-members' && <TeamTab token={token} manageTeam canAssignManagementRoles={user.role === 'admin'} />}
        {active === 'personal' && <PersonalAttendance token={token} />}
      </main>
    </PortalShell>
  );
}
