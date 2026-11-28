'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { PortalDialog } from '@/components/PortalShell';
import { departmentApi, departmentIconOptions, departmentPillars, type DepartmentItem } from '@/lib/api';

const blank: DepartmentItem = {
  id: 0, name: '', pillar: 'CREATE', scope: '', deliverables: [],
  fulfillment: '', icon: 'other', sort_order: 10, published: true,
};

export default function DepartmentsTab({ token }: { token: string }) {
  const [items, setItems] = useState<DepartmentItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState<DepartmentItem | null>(null);
  const [deliverables, setDeliverables] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [availabilityId, setAvailabilityId] = useState<number | null>(null);
  const [availabilityError, setAvailabilityError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    departmentApi.listAdmin(token, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      setItems(data);
      setStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error');
    });
    return () => controller.abort();
  }, [token, attempt]);

  function open(item: DepartmentItem) {
    setError('');
    setDraft(item);
    setDeliverables(item.deliverables.join('\n'));
  }

  async function toggleAvailability(item: DepartmentItem) {
    setAvailabilityId(item.id);
    setAvailabilityError('');
    setNotice('');
    try {
      const { enabled } = await departmentApi.setEnabled(token, item.id, !item.published);
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, published: enabled } : entry));
      setNotice(`${item.name} ${enabled ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      setAvailabilityError(err instanceof Error ? err.message : 'Could not update department availability.');
    } finally {
      setAvailabilityId(null);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || saving) return;
    setSaving(true);
    setError('');
    try {
      const saved = await departmentApi.save(token, { ...draft, deliverables: deliverables.split('\n') });
      setItems((current) => [...current.filter((item) => item.id !== saved.id), saved]
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id));
      setNotice(`${saved.name} saved.`);
      setDraft(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the department.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="department-admin-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="department-admin-title" className="text-xl font-semibold">Core departments</h2>
          <p className="text-sm">Manage the public Services cards. Lower display numbers appear first.</p>
        </div>
        <button type="button" className="portal-primary" disabled={status !== 'ready'}
          onClick={() => open({ ...blank, sort_order: Math.max(0, ...items.map((item) => item.sort_order)) + 10 })}>
          Add department
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {availabilityError && <p role="alert">{availabilityError}</p>}
      {status === 'loading' && <p role="status">Loading departments…</p>}
      {status === 'error' && (
        <div role="alert">
          Could not load departments.{' '}
          <button type="button" className="portal-secondary" onClick={() => { setStatus('loading'); setAttempt((value) => value + 1); }}>Retry</button>
        </div>
      )}
      {status === 'ready' && (
        items.length ? (
          <ul className="grid gap-3">
            {items.map((item) => (
              <li key={item.id} className="portal-inset flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 break-words">
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="text-sm">{item.pillar} · Order {item.sort_order}</p>
                </div>
                <div className="portal-catalog-actions">
                  <span className="portal-catalog-status" data-enabled={item.published}>{item.published ? 'Enabled' : 'Disabled'}</span>
                  <button type="button" className="portal-secondary" disabled={availabilityId !== null}
                    aria-label={`${item.published ? 'Disable' : 'Enable'} ${item.name}`} onClick={() => void toggleAvailability(item)}>
                    {availabilityId === item.id ? 'Saving…' : item.published ? 'Disable' : 'Enable'}
                  </button>
                  <button type="button" className="portal-secondary" disabled={availabilityId === item.id}
                    aria-label={`Edit ${item.name}`} onClick={() => open(item)}>Edit</button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p>No departments yet.</p>
      )}
      {draft && (
        <PortalDialog title={draft.id ? 'Edit department' : 'Add department'}
          description="Published departments appear in the homepage Services section."
          onDismiss={() => { if (!saving) setDraft(null); }}>
          <form onSubmit={save} className="portal-form">
            {error && <p role="alert" className="portal-inset">{error}</p>}
            <label>Name<input required autoFocus value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <div className="portal-form-row">
              <label>Pillar<select value={draft.pillar} onChange={(e) => setDraft({ ...draft, pillar: e.target.value as DepartmentItem['pillar'] })}>
                {departmentPillars.map((pillar) => <option key={pillar} value={pillar}>{pillar[0] + pillar.slice(1).toLowerCase()}</option>)}
              </select></label>
              <label>Icon<select value={draft.icon} onChange={(e) => setDraft({ ...draft, icon: e.target.value as DepartmentItem['icon'] })}>
                {Object.entries(departmentIconOptions).map(([icon, label]) => <option key={icon} value={icon}>{label}</option>)}
              </select></label>
            </div>
            <label>Description<textarea required rows={3} value={draft.scope} onChange={(e) => setDraft({ ...draft, scope: e.target.value })} /></label>
            <label>Deliverables (one per line)<textarea rows={4} value={deliverables} onChange={(e) => setDeliverables(e.target.value)} /></label>
            <div className="portal-form-row">
              <label>Fulfillment<input value={draft.fulfillment} onChange={(e) => setDraft({ ...draft, fulfillment: e.target.value })} /></label>
              <label>Display order<input type="number" min="0" max="2147483647" required value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })} /></label>
            </div>
            <label>Visibility<select value={draft.published ? 'published' : 'hidden'} onChange={(e) => setDraft({ ...draft, published: e.target.value === 'published' })}>
              <option value="published">Published</option>
              <option value="hidden">Hidden</option>
            </select></label>
            <div className="portal-dialog-actions">
              <button type="button" className="portal-secondary" disabled={saving} onClick={() => setDraft(null)}>Cancel</button>
              <button type="submit" className="portal-primary" disabled={saving}>{saving ? 'Saving…' : 'Save department'}</button>
            </div>
          </form>
        </PortalDialog>
      )}
    </section>
  );
}
