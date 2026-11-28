'use client';

import { useEffect, useState } from 'react';
import { PortalDialog } from './PortalShell';
import { staffWorkflowApi, websiteProfilesApi, type StaffRole, type StaffNode, type WebsiteProfile } from '@/lib/api';
import { leadershipTier } from '@/lib/teamLeadership';
import './website-profiles.css';

const blank: WebsiteProfile = { id: 0, kind: 'team', name: '', role: '', body: '', photo: '', published: false };

async function preparePhoto(file: File) {
  if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('Choose a JPEG or PNG up to 12 MB.');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser could not prepare the photo.');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const limit = Math.floor(512 * 1024 / 3) * 4;
    let cutoutData = '';
    try {
      const alpha = file.type === 'image/png' &&
        ctx.getImageData(0, 0, canvas.width, canvas.height).data.some((value, index) => index % 4 === 3 && value < 245);
      const cutout = alpha ? canvas : await (await import('@/lib/portraitCutout')).removePortraitBackground(canvas);
      let data = cutout.toDataURL('image/png');
      if (data.length > limit) {
        const smaller = document.createElement('canvas');
        smaller.width = Math.max(1, Math.round(cutout.width * .6));
        smaller.height = Math.max(1, Math.round(cutout.height * .6));
        const resized = smaller.getContext('2d');
        if (resized) {
          resized.drawImage(cutout, 0, 0, smaller.width, smaller.height);
          data = smaller.toDataURL('image/png');
        }
      }
      if (data.length <= limit) cutoutData = data;
    } catch {
      // A photo can still be saved when segmentation is unavailable.
    }
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#f3f7f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/jpeg', .82);
    if (data.length > limit) throw new Error('Choose a smaller photo.');
    return { photo: data, cutout: cutoutData };
  } finally {
    bitmap.close();
  }
}

export default function WebsiteProfilesTab({ token }: { token: string }) {
  const [items, setItems] = useState<WebsiteProfile[]>();
  const [draft, setDraft] = useState<WebsiteProfile>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoNote, setPhotoNote] = useState('');
  const [changing, setChanging] = useState<number>();
  const [canManageHierarchy, setCanManageHierarchy] = useState(false);
  const [roles, setRoles] = useState<StaffRole[]>();
  const [staff, setStaff] = useState<StaffNode[]>([]);
  const [employees, setEmployees] = useState<Awaited<ReturnType<typeof websiteProfilesApi.employees>>>();
  const [employeeError, setEmployeeError] = useState('');

  useEffect(() => {
    let active = true;
    websiteProfilesApi.listAdmin(token).then((list) => {
      if (active) setItems(list);
    }).catch(() => {
      if (active) setError('Could not load website profiles.');
    });
    websiteProfilesApi.employees(token).then((list) => {
      if (active) setEmployees(list);
    }).catch(() => {
      if (active) setEmployeeError('Could not load employees. Refresh to try again.');
    });
    staffWorkflowApi.team(token).then(async ({ can_manage }) => {
      if (!active) return;
      setCanManageHierarchy(can_manage);
      if (!can_manage) return;
      const structure = await staffWorkflowApi.structure(token);
      if (active) {
        setRoles(structure.roles);
        setStaff(structure.staff);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [token]);

  function edit(profile: WebsiteProfile) {
    setError('');
    setPhotoNote('');
    setDraft(profile);
  }

  async function processPhoto(file: File, existingPhoto?: string) {
    setPhotoBusy(true);
    setPhotoNote('');
    setError('');
    try {
      const prepared = await preparePhoto(file);
      setDraft((current) => current && { ...current, ...prepared, photo: existingPhoto ?? prepared.photo });
      if (!prepared.cutout) setPhotoNote('Background removal could not complete. The original photo is ready to save.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not read the photo.');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function changeVisibility(item: WebsiteProfile) {
    setChanging(item.id);
    setError('');
    try {
      const { published } = await websiteProfilesApi.setPublished(token, item.id, !item.published);
      setItems((current) => current?.map((profile) => profile.id === item.id ? { ...profile, published } : profile));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not change visibility.');
    } finally {
      setChanging(undefined);
    }
  }

  const availableEmployees = employees?.filter(({ id }) =>
    id === draft?.employee_id || !items?.some((item) => item.id !== draft?.id && item.employee_id === id));
  const leadershipOptions = (roles ?? []).flatMap((role) => {
    const person = staff.find(({ id }) => id === role.lead_id && id > 0);
    return person && leadershipTier(role.title) >= 0 && !items?.some(({ employee_id }) => employee_id === person.id)
      ? [{ title: role.title, person }] : [];
  });

  return <section className="portal-surface website-profile-panel">
    <div className="website-profile-actions">
      <button type="button" className="portal-primary" onClick={() => edit(blank)}>Add team profile</button>
      {canManageHierarchy && <button type="button" className="portal-secondary" onClick={() => edit({ ...blank, leadership: true })}>Add leadership profile</button>}
      <button type="button" className="portal-secondary" onClick={() => edit({ ...blank, kind: 'testimonial' })}>Add client testimonial</button>
    </div>
    {!draft && error && <p role="alert">{error}</p>}
    {!items && !error && <p role="status">Loading profiles…</p>}
    {items?.length === 0 && <p className="mt-4">No profiles or client quotes yet.</p>}
    <ul className="website-profile-list">
      {items?.map((item) => <li key={item.id} className="website-profile-row">
        <div>
          <strong>{item.name}</strong>
          <p>{item.kind === 'team' ? 'Team profile' : 'Client quote'}{item.role && ' · ' + item.role}</p>
          {item.kind === 'team' && <p>{item.parent_id ? `Reports to ${items.find((profile) => profile.id === item.parent_id)?.name ?? 'team member'}` : 'Top level'}</p>}
        </div>
        <div className="website-profile-actions">
          <span className="portal-catalog-status" data-enabled={item.published}>{item.published ? 'Live' : 'Hidden'}</span>
          {(item.kind !== 'team' || canManageHierarchy) && <button type="button" className="portal-secondary" disabled={changing !== undefined} onClick={() => void changeVisibility(item)}
            aria-label={changing === item.id ? 'Updating ' + item.name : (item.published ? 'Disable ' : 'Enable ') + item.name}>
            {changing === item.id ? 'Updating…' : item.published ? 'Disable' : 'Enable'}
          </button>}
          {item.kind === 'team' && !item.published && !canManageHierarchy && <small>Super-admin approval required</small>}
          <button type="button" className="portal-secondary" disabled={changing !== undefined} onClick={() => edit(item)}>Edit</button>
          {canManageHierarchy && item.kind === 'team' && <button type="button" className="portal-secondary" disabled={changing !== undefined}
            onClick={() => edit({ ...blank, parent_id: item.id })} aria-label={`Add direct report to ${item.name}`}>Add direct report</button>}
        </div>
      </li>)}
    </ul>
    {draft && <PortalDialog title={draft.id ? 'Edit website profile' : 'Add website profile'} description="Manage what appears on the public website. Staff accounts and internal reporting lines are managed under Staff hierarchy." onDismiss={() => { if (!saving && !photoBusy) setDraft(undefined); }}>
      <form className="portal-form website-profile-form" onSubmit={async (event) => {
        event.preventDefault();
        if (saving || photoBusy) return;
        setSaving(true);
        setError('');
        try {
          const saved = await websiteProfilesApi.save(token, draft);
          setItems((current) => current?.some((item) => item.id === saved.id)
            ? current.map((item) => item.id === saved.id ? saved : item) : [...(current ?? []), saved]);
          setDraft(undefined);
        } catch (failure) {
          setError(failure instanceof Error ? failure.message : 'Could not save this profile.');
        } finally {
          setSaving(false);
        }
      }}>
        {draft.kind === 'testimonial' && <p>A client testimonial is feedback a client has approved for publication on your website.</p>}
        <div className={draft.kind === 'testimonial' || (canManageHierarchy && !draft.leadership) ? 'portal-form-row' : undefined}>
          {draft.leadership ? <label>Appointed leader
            <select required value={draft.role} onChange={(event) => {
              const choice = leadershipOptions.find(({ title }) => title === event.target.value);
              if (choice) setDraft({ ...draft, name: choice.person.name, employee_id: choice.person.id, role: choice.title });
            }}>
              <option value="" disabled>{leadershipOptions.length ? 'Choose a leader' : 'No appointed leaders available'}</option>
              {leadershipOptions.map(({ title, person }) => <option key={title} value={title}>{person.name} · {title}</option>)}
            </select>
          </label> : draft.kind === 'team' ? <label>Employee
            <select required={!draft.id} disabled={saving || photoBusy || !employees}
              value={draft.employee_id ?? ''} onChange={(event) => {
                const employee = availableEmployees?.find(({ id }) => id === Number(event.target.value));
                if (employee) setDraft({ ...draft, name: employee.name, employee_id: employee.id });
              }}>
              <option value="" disabled>{draft.id && !draft.employee_id ? draft.name : employeeError ? 'Employee list unavailable' : !employees ? 'Loading employees…' : availableEmployees?.length ? 'Select an employee' : 'No available employees'}</option>
              {draft.employee_id && !availableEmployees?.some(({ id }) => id === draft.employee_id) &&
                <option value={draft.employee_id}>{draft.name} (existing profile)</option>}
              {availableEmployees?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
            {employeeError && <small>{employeeError}</small>}
          </label> : <label>Name<input required maxLength={160} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>}
          {draft.kind === 'team' && canManageHierarchy && !draft.leadership && <label>Public role<select value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })}>
            <option value="">{roles ? 'No public role' : 'Role catalog unavailable'}</option>
            {draft.role && !roles?.some(({ title }) => title === draft.role) && <option>{draft.role}</option>}
            {roles?.map(({ id, title }) => <option key={id}>{title}</option>)}
          </select></label>}
          {draft.kind === 'testimonial' && <label>Role or company<input maxLength={160} value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })} /></label>}
        </div>
        {canManageHierarchy && draft.kind === 'team' && <label>Reports to
          <select aria-describedby="website-profile-parent-hint" value={draft.parent_id ?? ''} onChange={(event) => setDraft({
            ...draft,
            parent_id: event.target.value ? Number(event.target.value) : null,
          })}>
            <option value="">Top level</option>
            {items?.filter((item) => item.kind === 'team' && item.id !== draft.id).map((item) =>
              <option key={item.id} value={item.id}>{item.name}{item.role ? ` · ${item.role}` : ''}{item.published ? '' : ' (hidden)'}</option>
            )}
          </select>
          <small id="website-profile-parent-hint">Published profiles appear under their published parent. If the parent is hidden, the profile appears at the top level.</small>
        </label>}
        {draft.kind === 'team' && <div className="website-profile-photo">
          {draft.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={draft.photo} width={64} height={64} alt="Profile photo preview" />
          )}
          <div>
            <label>Profile photo <span>JPEG or PNG, up to 12 MB</span>
              <input type="file" accept="image/jpeg,image/png" disabled={photoBusy || saving} onChange={async (event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) await processPhoto(file);
              }} />
            </label>
            {draft.photo && <button type="button" className="website-profile-remove" disabled={photoBusy || saving}
              onClick={() => { setPhotoNote(''); setDraft({ ...draft, photo: '', cutout: '' }); }}>Remove photo</button>}
            {draft.photo.startsWith('data:image/') && !draft.cutout &&
              <button type="button" className="website-profile-remove ml-3" disabled={photoBusy || saving} onClick={async () => {
                try {
                  const photo = await (await fetch(draft.photo)).blob();
                  await processPhoto(new File([photo], 'profile-photo', { type: photo.type }), draft.photo);
                } catch {
                  setError('Could not read the saved photo.');
                }
              }}>Generate hover cutout</button>}
            {photoBusy && <p role="status">Removing background…</p>}
            {photoNote && <p role="status">{photoNote}</p>}
          </div>
        </div>}
        {draft.kind === 'team' && <label>Caption
          <textarea rows={2} placeholder="A short introduction or a line in their own words" value={draft.caption ?? ''} onChange={(event) => setDraft({ ...draft, caption: Array.from(event.target.value).slice(0, 140).join('') })} />
          <small>{Array.from(draft.caption ?? '').length} / 140 characters</small>
        </label>}
        {draft.kind === 'team' && <div className="portal-form-row">
          <label>LinkedIn profile (optional)
            <input type="url" maxLength={2048} placeholder="https://www.linkedin.com/in/name" value={draft.linkedin_url ?? ''}
              onChange={(event) => setDraft({ ...draft, linkedin_url: event.target.value })} />
          </label>
          <label>Instagram profile (optional)
            <input type="url" maxLength={2048} placeholder="https://www.instagram.com/username" value={draft.instagram_url ?? ''}
              onChange={(event) => setDraft({ ...draft, instagram_url: event.target.value })} />
          </label>
        </div>}
        {draft.kind === 'testimonial' && <label>Client quote<textarea required maxLength={3500} rows={4}
          value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} /></label>}
        {error && <p role="alert">{error}</p>}
        <div className="portal-dialog-actions website-profile-footer">
          <button type="button" className="portal-secondary" disabled={saving || photoBusy} onClick={() => setDraft(undefined)}>Cancel</button>
          <button type="submit" className="portal-primary" disabled={saving || photoBusy || (draft.kind === 'team' && !draft.id && !draft.employee_id)}>{saving ? 'Saving…' : draft.id ? 'Save changes' : 'Save draft'}</button>
        </div>
      </form>
    </PortalDialog>}
  </section>;
}
