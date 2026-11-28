'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Clock, Plus, RefreshCw } from 'lucide-react';
import { hrApi, type AttendanceRecord, type LeaveForm, type LeaveRecord } from '@/lib/api';
import { PortalDialog } from '@/components/PortalShell';

const emptyLeave: LeaveForm = { start_date: '', end_date: '', leave_type: 'Annual', reason: '' };
const timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const dateRange = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

export default function PersonalAttendance({ token }: { token: string }) {
  const [mode, setMode] = useState<'attendance' | 'leave'>('attendance');
  const [shifts, setShifts] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState<LeaveForm | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const request = mode === 'attendance'
      ? hrApi.attendance(token, undefined, signal).then((records) => { if (!signal.aborted) setShifts(records ?? []); })
      : hrApi.leave(token, false, signal).then((records) => { if (!signal.aborted) setLeaves(records ?? []); });
    request.catch((error) => {
      if (!signal.aborted) setLoadError(error instanceof Error ? error.message : 'Could not load your records.');
    }).finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, mode, revision]);

  function refresh() {
    setLoading(true);
    setLoadError('');
    setRevision((value) => value + 1);
  }

  async function save(action: () => Promise<unknown>, message: string) {
    if (saving) return;
    setSaving(true);
    setActionError('');
    setNotice('');
    try {
      await action();
      setForm(null);
      setNotice(message);
      refresh();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not save your changes.');
    } finally {
      setSaving(false);
    }
  }

  function submitLeave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form) void save(() => hrApi.requestLeave(token, form), 'Leave request submitted.');
  }

  const openShift = shifts.find((shift) => !shift.check_out);

  return (
    <div className="portal-attendance-page">
      <div className="portal-attendance-toolbar">
        <div className="portal-case-categories" role="group" aria-label="Personal records">
          <button type="button" className="portal-secondary" aria-pressed={mode === 'attendance'} disabled={saving} onClick={() => { if (mode !== 'attendance') { setNotice(''); setActionError(''); setMode('attendance'); refresh(); } }}><Clock size={16} aria-hidden="true" /> My attendance</button>
          <button type="button" className="portal-secondary" aria-pressed={mode === 'leave'} disabled={saving} onClick={() => { if (mode !== 'leave') { setNotice(''); setActionError(''); setMode('leave'); refresh(); } }}><CalendarDays size={16} aria-hidden="true" /> My leave</button>
        </div>
        <button type="button" className="portal-icon-button" aria-label="Refresh personal records" onClick={refresh} disabled={loading || saving}><RefreshCw size={16} aria-hidden="true" /></button>
      </div>
      {notice && <p className="portal-inset" role="status">{notice}</p>}
      {actionError && !form && <p className="portal-inset" role="alert">{actionError}</p>}
      {loading ? <p className="portal-inset" role="status">Loading your records…</p> : loadError ? (
        <div className="portal-tab-panel portal-surface portal-hr-shift"><p role="alert">{loadError}</p><button type="button" className="portal-secondary" onClick={refresh}>Retry</button></div>
      ) : mode === 'attendance' ? (
        <>
          <section className="portal-tab-panel portal-surface portal-hr-shift portal-attendance-shift" aria-label="Current shift">
            <div>
              <p className="portal-attendance-caption">Current shift</p>
              <h2>{openShift ? 'You’re clocked in' : 'You’re clocked out'}</h2>
              <p>{openShift ? `Started at ${timestamp.format(new Date(openShift.check_in))}` : 'Clock in when you start work.'}</p>
            </div>
            <button type="button" className="portal-primary" disabled={saving} onClick={() => save(() => hrApi.clock(token, openShift ? 'checkout' : 'checkin'), openShift ? 'Clock-out recorded.' : 'Clock-in recorded.')}>
              <Clock size={17} aria-hidden="true" /> {saving ? 'Saving…' : openShift ? 'Clock out' : 'Clock in'}
            </button>
          </section>
          <section className="portal-tab-panel portal-surface" aria-label="Attendance history">
            <h2 className="portal-subheading">Attendance history</h2>
            {shifts.length === 0 ? <p className="portal-hr-empty">No attendance entries yet.</p> : (
              <div className="portal-list-scroll custom-scrollbar" data-lenis-prevent tabIndex={0} role="region" aria-label="Scroll attendance history">
                <table className="portal-hr-table">
                  <thead><tr><th scope="col">Clocked in</th><th scope="col">Clocked out</th></tr></thead>
                  <tbody>{shifts.map((shift) => <tr key={shift.id}><td>{timestamp.format(new Date(shift.check_in))}</td><td>{shift.check_out ? timestamp.format(new Date(shift.check_out)) : 'In progress'}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="portal-tab-panel portal-surface" aria-label="Leave requests">
          <div className="portal-hr-shift">
            <h2 className="portal-subheading">Leave requests</h2>
            <button type="button" className="portal-primary" onClick={() => { setActionError(''); setForm(emptyLeave); }}><Plus size={17} aria-hidden="true" /> Request leave</button>
          </div>
          {leaves.length === 0 ? <p className="portal-hr-empty">No leave requests yet.</p> : (
            <ul className="portal-list-scroll portal-hr-requests custom-scrollbar" data-lenis-prevent tabIndex={0} aria-label="Scroll leave history">
              {leaves.map((leave) => (
                <li key={leave.id} className="portal-hr-request">
                  <div className="portal-hr-shift">
                    <div><h3 className="portal-subheading">{leave.leave_type}</h3><p>{dateRange.formatRange(new Date(leave.start_date), new Date(leave.end_date))}</p></div>
                    <span className="portal-case-category portal-hr-status" data-status={leave.status}>{leave.status}</span>
                  </div>
                  <p>{leave.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {form && (
        <PortalDialog title="Request leave" description="Choose the dates and give your team a short reason." onDismiss={() => { if (!saving) setForm(null); }}>
          <form className="portal-form" onSubmit={submitLeave}>
            {actionError && <p className="portal-inset" role="alert">{actionError}</p>}
            <div className="portal-form-row">
              <label>Start date<input required autoFocus type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} /></label>
              <label>End date<input required type="date" min={form.start_date || undefined} value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} /></label>
            </div>
            <label>Leave type<select value={form.leave_type} onChange={(event) => setForm({ ...form, leave_type: event.target.value })}>
              <option>Annual</option><option>Sick</option><option>Personal</option><option>Other</option>
            </select></label>
            <label>Reason<textarea required rows={3} maxLength={1000} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></label>
            <div className="portal-dialog-actions">
              <button type="button" className="portal-secondary" disabled={saving} onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="portal-primary" disabled={saving}>{saving ? 'Submitting…' : 'Submit request'}</button>
            </div>
          </form>
        </PortalDialog>
      )}
    </div>
  );
}
