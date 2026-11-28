'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, RefreshCw, Users } from 'lucide-react';
import { hrApi, type AttendanceRecord, type TeamAttendanceDay } from '@/lib/api';
import { workspaceRoleLabel } from '@/lib/workspace';

function localDay() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((value) => String(value).padStart(2, '0')).join('-');
}

const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const states = { open: 'Clocked in', closed: 'Clocked out', missing: 'No check-in' };

function attendanceStatus(row: TeamAttendanceDay) {
  return !row.check_in ? 'missing' : row.check_out ? 'closed' : 'open';
}

function MemberHistory({ token, member }: { token: string; member: TeamAttendanceDay }) {
  const [result, setResult] = useState<{ records: AttendanceRecord[] } | { error: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    hrApi.attendance(token, member.user_id, controller.signal).then((records) => {
      if (!controller.signal.aborted) setResult({ records: records ?? [] });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ error: error instanceof Error ? error.message : 'Could not load attendance history.' });
    });
    return () => controller.abort();
  }, [token, member.user_id]);

  return (
    <section className="portal-tab-panel portal-surface" aria-label="Selected member’s attendance history">
      <h2 className="portal-subheading">{member.name} · Attendance history</h2>
      {!result ? <p className="portal-hr-empty" role="status">Loading history…</p> : 'error' in result ? (
        <p className="portal-hr-empty" role="alert">{result.error}</p>
      ) : result.records.length === 0 ? <p className="portal-hr-empty">No attendance entries yet.</p> : (
        <div className="portal-list-scroll custom-scrollbar" data-lenis-prevent tabIndex={0} aria-label="Scroll attendance history" role="region">
          <table className="portal-hr-table">
            <thead><tr><th scope="col">Clocked in</th><th scope="col">Clocked out</th></tr></thead>
            <tbody>{result.records.map((row) => <tr key={row.id}><td>{timestamp.format(new Date(row.check_in))}</td><td>{row.check_out ? timestamp.format(new Date(row.check_out)) : 'In progress'}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function TeamAttendance({ token }: { token: string }) {
  const [day, setDay] = useState(localDay);
  const [rows, setRows] = useState<TeamAttendanceDay[]>([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | keyof typeof states>('all');
  const [member, setMember] = useState<TeamAttendanceDay | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const start = new Date(`${day}T00:00:00`);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    hrApi.teamAttendance(token, start, end, controller.signal).then((records) => {
      if (!controller.signal.aborted) setRows(records);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not load the attendance register.');
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, day, revision]);

  const counts = [
    { icon: CheckCircle2, name: 'Marked attendance', value: rows.filter((row) => row.check_in).length },
    { icon: Clock, name: 'Clocked in', value: rows.filter((row) => attendanceStatus(row) === 'open').length },
    { icon: Users, name: 'No check-in', value: rows.filter((row) => !row.check_in).length },
  ];
  const visible = statusFilter === 'all' ? rows : rows.filter((row) => attendanceStatus(row) === statusFilter);

  return (
    <div className="portal-attendance-page">
      <div className="portal-tab-panel portal-surface portal-attendance-toolbar">
        <label className="portal-hr-picker">Attendance date
          <input type="date" className="portal-field" value={day} onChange={(event) => { if (event.target.value && event.target.value !== day) { setLoading(true); setError(''); setDay(event.target.value); } }} />
        </label>
        <div className="portal-page-actions">
          <button type="button" className="portal-secondary" onClick={() => { setDay(localDay()); setError(''); setLoading(true); setRevision((value) => value + 1); }}><CalendarDays size={16} aria-hidden="true" /> Today</button>
          <button type="button" className="portal-icon-button" aria-label="Refresh team attendance" disabled={loading} onClick={() => { setLoading(true); setError(''); setRevision((value) => value + 1); }}><RefreshCw size={16} aria-hidden="true" /></button>
        </div>
      </div>
      {loading ? <p className="portal-inset" role="status">Loading team attendance…</p> : error ? <p className="portal-inset" role="alert">{error}</p> : (
        <>
          <div className="portal-attendance-metrics">
            {counts.map(({ icon: Icon, name, value }) => (
              <div className="portal-surface portal-attendance-metric" key={name}><span className="portal-metric-icon"><Icon size={17} aria-hidden="true" /></span><div><strong>{value}</strong><p>{name}</p></div></div>
            ))}
          </div>
          <section className="portal-tab-panel portal-surface" aria-label="Daily attendance register">
            <div className="portal-attendance-toolbar">
              <div><h2 className="portal-subheading">Daily attendance register</h2><p className="portal-hr-empty">Times are shown in your browser’s time zone.</p></div>
              <label className="portal-hr-picker">Status
                <select className="portal-field" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
                  <option value="all">All statuses</option><option value="open">Clocked in</option><option value="closed">Clocked out</option><option value="missing">No check-in</option>
                </select>
              </label>
            </div>
            {visible.length === 0 ? <p className="portal-hr-empty">No team members match this filter.</p> : (
              <ul className="portal-list-scroll portal-attendance-register custom-scrollbar" data-lenis-prevent tabIndex={0} aria-label="Scroll team attendance">
                {visible.map((row) => (
                  <li key={row.user_id} className="portal-attendance-row">
                    <div className="portal-directory-person"><strong>{row.name}</strong><span>{workspaceRoleLabel(row.role)}</span></div>
                    <span className="portal-attendance-status" data-status={attendanceStatus(row)}>{states[attendanceStatus(row)]}</span>
                    <div className="portal-attendance-hours"><span><small>First in</small>{row.check_in ? clock.format(new Date(row.check_in)) : '—'}</span><span><small>Last out</small>{row.check_out ? clock.format(new Date(row.check_out)) : '—'}</span></div>
                    <button type="button" className="portal-secondary" aria-pressed={member?.user_id === row.user_id} aria-label={`View attendance history for ${row.name}`} onClick={() => setMember(member?.user_id === row.user_id ? null : row)}>History</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      {member && <MemberHistory key={`${member.user_id}-${revision}`} token={token} member={member} />}
    </div>
  );
}
