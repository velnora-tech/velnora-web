'use client';

import { useState, useEffect } from 'react';
import { Briefcase, Edit3, Eye, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { PortalDialog } from '@/components/PortalShell';
import { portfolioApi, type CaseStudyData } from '@/lib/api';

const PILLARS = ['All', 'Create', 'Market', 'Grow', 'SEO', 'Web Design', 'Content', 'Branding', 'Performance Ads', 'Growth Strategy'];
const emptyForm = {
  published: false,
  client: '', industry: '', cat: 'Growth Strategy', result: '', metric: '', beforeAfter: '',
  coverImage: '', coverAlt: '', desc: '', deliverables: '', problem: '', solution: '', outcome: '', barPercent: '85%',
};

export default function PortfolioTab({ token }: { token: string }) {
  const [items, setItems] = useState<CaseStudyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedPillar, setSelectedPillar] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CaseStudyData | null>(null);
  const [previewItem, setPreviewItem] = useState<CaseStudyData | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [listError, setListError] = useState('');
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState(emptyForm);

  const loadData = async () => {
    setLoading(true);
    setListError('');
    try {
      const data = await portfolioApi.listAdmin(token);
      setItems(data);
    } catch {
      setListError('Could not load case studies. Try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleUpdate = () => {
      loadData();
    };

    window.addEventListener('velnora_portfolio_updated', handleUpdate);
    return () => window.removeEventListener('velnora_portfolio_updated', handleUpdate);
  }, []);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormData(emptyForm);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: CaseStudyData) => {
    setEditingItem(item);
    setFormData({
      published: !!item.published,
      client: item.client, industry: item.industry, cat: item.cat, result: item.result,
      metric: item.metric, beforeAfter: item.beforeAfter, desc: item.desc,
      deliverables: item.deliverables.join(', '), coverImage: item.coverImage || '', coverAlt: item.coverAlt || '',
      problem: item.modalDetails?.problem || '', solution: item.modalDetails?.solution || '',
      outcome: item.modalDetails?.outcome || '', barPercent: item.barPercent || '85%',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formData.client.trim() || saving) return;
    const { problem, solution, outcome, deliverables, ...fields } = formData;
    const payload: Partial<CaseStudyData> = {
      ...fields,
      client: fields.client.trim(),
      industry: fields.industry.trim() || 'General Industry',
      beforeAfter: fields.beforeAfter.trim(),
      coverImage: fields.coverImage.trim(),
      coverAlt: fields.coverAlt.trim(),
      deliverables: deliverables.split(',').map((label) => label.trim()).filter(Boolean),
      modalDetails: { problem: problem.trim(), solution: solution.trim(), outcome: outcome.trim() },
    };

    setSaving(true);
    setFormError('');
    try {
      if (editingItem) await portfolioApi.update(token, editingItem.id, payload);
      else await portfolioApi.create(token, payload);
      window.dispatchEvent(new Event('velnora_portfolio_updated'));
      setIsModalOpen(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch {
      setFormError('Could not save the case study. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deleting) return;
    setDeleting(true);
    setListError('');
    try {
      await portfolioApi.delete(token, id);
      setDeleteConfirmId(null);
      window.dispatchEvent(new Event('velnora_portfolio_updated'));
    } catch {
      setListError('Could not delete the case study. Try again.');
    } finally {
      setDeleting(false);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredItems = items.filter((item) => (
    (selectedPillar === 'All' || item.cat.toLowerCase() === selectedPillar.toLowerCase()) &&
    [item.client, item.industry, item.metric, item.desc].some((field) => field.toLowerCase().includes(query))
  ));

  const clearFilters = () => {
    setSearch('');
    setSelectedPillar('All');
  };

  return (
    <div className="portal-case-studies">
      <section className="portal-tab-panel portal-surface" aria-label="Case study controls">
        <div className="portal-case-toolbar">
          <p aria-live="polite">{filteredItems.length} of {items.length} case studies</p>
          <div className="portal-page-actions">
            <button type="button" className="portal-icon-button" onClick={loadData} disabled={loading} aria-label="Refresh case studies">
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            </button>
            <button type="button" className="portal-primary" onClick={handleOpenCreate}>
              <Plus size={17} aria-hidden="true" /> Add case study
            </button>
          </div>
        </div>
        <div className="portal-case-filters">
          <div className="portal-case-categories" role="group" aria-label="Filter by category">
            {PILLARS.map((pillar) => (
              <button type="button" key={pillar} className="portal-filter-chip" aria-pressed={selectedPillar === pillar} onClick={() => setSelectedPillar(pillar)}>
                {pillar}
              </button>
            ))}
          </div>
          <input type="search" className="portal-field" aria-label="Search case studies" placeholder="Search cases or metrics" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
      </section>

      {savedSuccess && <p className="portal-inset" role="status">Case study saved.</p>}
      {listError && <p className="portal-inset" role="alert">{listError}</p>}

      {loading ? (
        <div className="portal-tab-panel portal-surface" role="status">Loading case studies…</div>
      ) : !filteredItems.length ? (
        <div className="portal-case-empty portal-surface">
          <span className="portal-metric-icon"><Briefcase size={20} aria-hidden="true" /></span>
          <h2>{items.length ? 'No matching case studies' : 'No case studies yet'}</h2>
          <p>{items.length ? 'Try a different search or clear the category filter.' : 'Add a case study to showcase a project and its results.'}</p>
          {items.length ? (
            <button type="button" className="portal-secondary" onClick={clearFilters}>Clear filters</button>
          ) : (
            <button type="button" className="portal-secondary" onClick={handleOpenCreate}>Add a case study</button>
          )}
        </div>
      ) : (
        <div className="portal-case-grid">
          {filteredItems.map((item) => (
            <article key={item.id} className="portal-case-card portal-tab-panel portal-surface">
              <div className="portal-case-info">
                <span className="portal-case-category">{item.sample ? 'Fictional sample' : item.published ? 'Published' : 'Draft'} · {item.cat}</span>
                <h2>{item.client}</h2>
                <p>{item.industry}</p>
                {item.result && <div className="portal-inset"><strong>{item.result}</strong>{item.metric && <span>{item.metric}</span>}</div>}
                {item.desc && <p className="line-clamp-3">{item.desc}</p>}
                {item.deliverables.length > 0 && (
                  <ul className="portal-case-tags" aria-label="Deliverables">
                    {item.deliverables.slice(0, 3).map((label, index) => <li key={index}>{label}</li>)}
                  </ul>
                )}
              </div>
              <div className="portal-case-card-actions">
                {deleteConfirmId === item.id ? (
                  <>
                    <span>Delete this case study?</span>
                    <button type="button" className="portal-secondary" disabled={deleting} onClick={() => handleDelete(item.id)}>Delete</button>
                    <button type="button" className="portal-secondary" disabled={deleting} onClick={() => setDeleteConfirmId(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="portal-secondary" onClick={() => setPreviewItem(item)}><Eye size={16} aria-hidden="true" /> Preview</button>
                    <button type="button" className="portal-icon-button" aria-label={'Edit ' + item.client} onClick={() => handleOpenEdit(item)}><Edit3 size={16} aria-hidden="true" /></button>
                    <button type="button" className="portal-icon-button" aria-label={'Delete ' + item.client} onClick={() => setDeleteConfirmId(item.id)}><Trash2 size={16} aria-hidden="true" /></button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {isModalOpen && (
        <PortalDialog title={editingItem ? 'Edit case study' : 'Add case study'} description="Record the project story, deliverables, and results for Selected Work." onDismiss={() => { if (!saving) setIsModalOpen(false); }}>
          <form onSubmit={handleSubmit} className="portal-form">
            {formError && <p className="portal-inset" role="alert">{formError}</p>}
            <label><span>Show on the website</span><input type="checkbox" disabled={editingItem?.sample} checked={formData.published} onChange={(event) => setFormData({ ...formData, published: event.target.checked })} /></label>
            <div className="portal-form-row">
              <label>Client name<input required autoFocus value={formData.client} onChange={(event) => setFormData({ ...formData, client: event.target.value })} /></label>
              <label>Industry<input required value={formData.industry} onChange={(event) => setFormData({ ...formData, industry: event.target.value })} /></label>
            </div>
            <label>
              Category
              <select value={formData.cat} onChange={(event) => setFormData({ ...formData, cat: event.target.value })}>
                {PILLARS.slice(1).map((pillar) => <option key={pillar}>{pillar}</option>)}
              </select>
            </label>
            <div className="portal-form-row">
              <label>Headline result<input placeholder="e.g. +32%" required={Boolean(formData.metric.trim())} value={formData.result} onChange={(event) => setFormData({ ...formData, result: event.target.value })} /></label>
              <label>Metric<input placeholder="e.g. Organic traffic" required={Boolean(formData.result.trim())} value={formData.metric} onChange={(event) => setFormData({ ...formData, metric: event.target.value })} /></label>
            </div>
            <div className="portal-form-row">
              <label>Before and after<input placeholder="e.g. 12K to 34K monthly visits" value={formData.beforeAfter} onChange={(event) => setFormData({ ...formData, beforeAfter: event.target.value })} /></label>
              <label>Deliverables (comma-separated)<input value={formData.deliverables} onChange={(event) => setFormData({ ...formData, deliverables: event.target.value })} /></label>
            </div>
            <label>Project summary<textarea rows={3} value={formData.desc} onChange={(event) => setFormData({ ...formData, desc: event.target.value })} /></label>
            <div className="portal-form-row">
              <label>Cover image URL<input type="text" placeholder="https://example.com/project.webp" value={formData.coverImage} onChange={(event) => setFormData({ ...formData, coverImage: event.target.value })} /></label>
              <label>Cover image description<input required={Boolean(formData.coverImage.trim())} value={formData.coverAlt} onChange={(event) => setFormData({ ...formData, coverAlt: event.target.value })} /></label>
            </div>
            <label>Problem<textarea rows={2} value={formData.problem} onChange={(event) => setFormData({ ...formData, problem: event.target.value })} /></label>
            <label>Solution<textarea rows={2} value={formData.solution} onChange={(event) => setFormData({ ...formData, solution: event.target.value })} /></label>
            <label>Outcome<textarea rows={2} value={formData.outcome} onChange={(event) => setFormData({ ...formData, outcome: event.target.value })} /></label>
            <div className="portal-dialog-actions">
              <button type="button" className="portal-secondary" disabled={saving} onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="submit" className="portal-primary" disabled={saving}>{saving ? 'Saving…' : 'Save case study'}</button>
            </div>
          </form>
        </PortalDialog>
      )}

      {previewItem && (
        <PortalDialog title={previewItem.client} description={[previewItem.cat, previewItem.industry].filter(Boolean).join(' · ')} onDismiss={() => setPreviewItem(null)}>
          <div className="portal-case-preview">
            {previewItem.result && <p className="portal-inset"><strong>{previewItem.result}</strong> {previewItem.metric}</p>}
            {previewItem.beforeAfter && <p>{previewItem.beforeAfter}</p>}
            {previewItem.desc && <p>{previewItem.desc}</p>}
            {([['Problem', previewItem.modalDetails?.problem], ['Solution', previewItem.modalDetails?.solution], ['Outcome', previewItem.modalDetails?.outcome]] as const)
              .filter(([, detail]) => detail)
              .map(([label, detail]) => <div key={label} className="portal-inset"><h3 className="portal-subheading">{label}</h3><p>{detail}</p></div>)}
          </div>
        </PortalDialog>
      )}
    </div>
  );
}
