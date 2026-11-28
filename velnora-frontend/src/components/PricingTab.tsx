'use client';
import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2, Edit2, Loader2, Sparkles, X, Check, DollarSign } from 'lucide-react';
import { pricingApi, type PricingItem } from '@/lib/api';
import ServicePrice from '@/components/ServicePrice';

interface PricingTabProps {
  token: string;
}

export default function PricingTab({ token }: PricingTabProps) {
  const [items, setItems] = useState<PricingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PricingItem | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Form states
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'single' | 'monthly'>('single');
  const [price, setPrice] = useState<number>(0);
  const [priceSuffix, setPriceSuffix] = useState('onwards');
  const [description, setDescription] = useState('');
  const [features, setFeatures] = useState<string[]>([]);
  const [newFeature, setNewFeature] = useState('');
  const [serviceType, setServiceType] = useState('other');
  const [discountPrice, setDiscountPrice] = useState<number>(0);
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityId, setAvailabilityId] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const [listError, setListError] = useState('');

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      setItems(await pricingApi.listAdmin(token));
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Could not load packages.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  async function toggleAvailability(item: PricingItem) {
    setAvailabilityId(item.id);
    setListError('');
    setNotice('');
    try {
      const { enabled } = await pricingApi.setEnabled(token, item.id, !item.enabled);
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, enabled } : entry));
      setNotice(`${item.name} ${enabled ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Could not update package availability.');
    } finally {
      setAvailabilityId(null);
    }
  }

  const openAdd = () => {
    setEditingItem(null);
    setName('');
    setCategory('single');
    setPrice(0);
    setPriceSuffix('onwards');
    setDescription('');
    setFeatures([]);
    setNewFeature('');
    setServiceType('other');
    setDiscountPrice(0);
    setDiscountType('flat');
    setDiscountPercent(0);
    setSaveError('');
    setFormOpen(true);
  };

  const openEdit = (item: PricingItem) => {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category);
    setPrice(item.price);
    setPriceSuffix(item.price_suffix);
    setDescription(item.description);
    setFeatures(item.features || []);
    setNewFeature('');
    setServiceType(item.service_type || 'other');
    setDiscountPrice(item.discount_price || 0);
    setDiscountType(item.discount_type || 'flat');
    setDiscountPercent(item.discount_percent || 0);
    setSaveError('');
    setFormOpen(true);
  };

  const handleAddFeature = () => {
    if (newFeature.trim() && !features.includes(newFeature.trim())) {
      setFeatures([...features, newFeature.trim()]);
      setNewFeature('');
    }
  };

  const handleRemoveFeature = (feat: string) => {
    setFeatures(features.filter(f => f !== feat));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    if (!name.trim() || !priceSuffix.trim() || price <= 0) {
      setSaveError('Enter a name, a positive list price, and a billing suffix.');
      return;
    }
    if (discountType === 'flat' && (discountPrice < 0 || discountPrice >= price)) {
      setSaveError('Enter a sale price below the list price, or leave it blank to remove the discount.');
      return;
    }
    if (discountType === 'percent' && (discountPercent < 0 || discountPercent > 100)) {
      setSaveError('Enter a percentage from 0 to 100.');
      return;
    }
    setSubmitting(true);

    const payload = {
      name: name.trim(),
      category,
      price: Number(price),
      price_suffix: priceSuffix.trim(),
      features,
      description,
      service_type: serviceType,
      discount_price: discountType === 'flat' ? discountPrice : 0,
      discount_type: discountType,
      discount_percent: discountType === 'percent' ? discountPercent : 0,
    };

    try {
      const saved = editingItem
        ? await pricingApi.update(token, editingItem.id, payload)
        : await pricingApi.create(token, payload);
      setItems((current) => [...current.filter((item) => item.id !== saved.id), saved]);
      setFormOpen(false);
      await fetchItems();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the service price. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this service/plan?')) return;
    try {
      await pricingApi.delete(token, id);
      fetchItems();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            Configure Services &amp; Pricing
          </h2>
          <p className="text-xs text-gray-500 mt-1">Manage single-purchase creative deliverables and monthly performance retainer plans.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search services..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-white/5 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 outline-none transition-all w-full sm:w-64"
          />
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-xs hover:scale-[1.02] shadow-[0_0_20px_rgba(147,51,234,0.3)] transition-all shrink-0"
          >
            <Plus className="w-4 h-4" /> Add Service / Plan
          </button>
        </div>
      </div>

      {notice && <p role="status">{notice}</p>}
      {listError && <div role="alert">{listError}{items.length === 0 && (
        <button type="button" className="portal-secondary ml-2" onClick={fetchItems}>Retry</button>
      )}</div>}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
        </div>
      ) : items.length === 0 ? (!listError && (
        <div className="text-center py-20 border border-dashed border-white/10 rounded-2xl bg-white/[0.01]">
          <p className="text-gray-500 text-sm">No services configured. Click the button to add your first dynamic price model.</p>
        </div>
      )) : (
        <div className="portal-pricing-grid">
          {items
            .filter(item => {
              if (!searchQuery) return true;
              return item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                     (item.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                     (item.service_type || '').toLowerCase().includes(searchQuery.toLowerCase());
            })
            .map((item) => (
            <div
              key={item.id}
              className="p-6 rounded-[16px] glass-panel bg-[rgba(255,255,255,0.06)] border border-white/12 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-[rgba(255,255,255,0.08)] hover:border-white/20 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.15)] hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between group"
              style={{
                WebkitBackdropFilter: 'blur(20px) saturate(160%)',
                backdropFilter: 'blur(20px) saturate(160%)',
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="min-w-0 break-words">
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full text-[.625rem] font-bold border uppercase tracking-wider ${
                        item.category === 'monthly'
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                          : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                      }`}>
                        {item.category === 'monthly' ? 'Monthly' : 'One-time'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[.625rem] font-bold border uppercase tracking-wider bg-white/5 text-gray-400 border-white/10">
                        {item.service_type || 'other'}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white mt-2 group-hover:text-purple-300 transition-colors">{item.name}</h3>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => openEdit(item)}
                      disabled={availabilityId === item.id}
                      className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      disabled={availabilityId === item.id}
                      className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mb-4"><ServicePrice item={item} /></div>

                <p className="text-xs text-gray-400 leading-relaxed mb-4">{item.description}</p>

                {item.features && item.features.length > 0 && (
                  <div className="space-y-2 border-t border-white/5 pt-4">
                    <h4 className="text-[.675rem] font-bold uppercase tracking-wider text-gray-500">Included deliverables</h4>
                    <ul className="space-y-1.5">
                      {item.features.map((f, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs text-gray-300">
                          <Check className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="portal-catalog-actions portal-pricing-actions">
                <span className="portal-catalog-status" data-enabled={item.enabled}>{item.enabled ? 'Enabled' : 'Disabled'}</span>
                <button type="button" className="portal-secondary" disabled={availabilityId !== null}
                  aria-label={`${item.enabled ? 'Disable' : 'Enable'} ${item.name}`} onClick={() => void toggleAvailability(item)}>
                  {availabilityId === item.id ? 'Saving…' : item.enabled ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {formOpen && mounted && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div
            className="absolute inset-0"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.65)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
            onClick={() => setFormOpen(false)}
          />

          <div className="relative w-full max-w-3xl rounded-2xl border pricing-modal p-6 sm:p-8 shadow-2xl max-h-[95vh] overflow-y-auto z-10">
            <button
              onClick={() => setFormOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-black/5 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-gray-500 dark:text-gray-300 hover:text-purple-600 dark:hover:text-white transition-all outline-none"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-xl font-black mb-6 flex items-center gap-2 pricing-modal-title">
              <Sparkles className="w-5 h-5 text-purple-500 dark:text-purple-400" />
              {editingItem ? 'Edit Pricing Service' : 'Add New Pricing Service'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-5">
              {saveError && <p role="alert" className="rounded-xl border border-rose-500/40 px-4 py-3 text-sm">{saveError}</p>}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Service / Plan Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Logo Design, Growth Plan"
                    className="w-full border rounded-xl px-4 py-2.5 text-xs outline-none transition-all pricing-modal-input font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Price Suffix *</label>
                  <input
                    required
                    value={priceSuffix}
                    onChange={(e) => setPriceSuffix(e.target.value)}
                    placeholder="e.g. onwards, month"
                    className="w-full border rounded-xl px-4 py-2.5 text-xs outline-none transition-all pricing-modal-input font-medium"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Category</label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const val = e.target.value as 'single' | 'monthly';
                      setCategory(val);
                      setPriceSuffix(val === 'monthly' ? 'month' : 'onwards');
                    }}
                    className="w-full border rounded-xl px-4 py-2.5 text-xs outline-none transition-all cursor-pointer pricing-modal-input font-medium"
                  >
                    <option value="single" className="pricing-modal-option">One-Time Asset</option>
                    <option value="monthly" className="pricing-modal-option">Monthly Plan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Price (INR) *</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">₹</span>
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={price || ''}
                      onChange={(e) => setPrice(Number(e.target.value))}
                      placeholder="149"
                      className="w-full border rounded-xl pl-8 pr-4 py-2.5 text-xs outline-none transition-all pricing-modal-input font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Service Type</label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full border rounded-xl px-4 py-2.5 text-xs outline-none transition-all cursor-pointer pricing-modal-input font-medium"
                  >
                    <option value="social" className="pricing-modal-option">Social &amp; Digital Content</option>
                    <option value="branding" className="pricing-modal-option">Brand Identity &amp; Assets</option>
                    <option value="development" className="pricing-modal-option">Web Development</option>
                    <option value="marketing" className="pricing-modal-option">Marketing &amp; Campaigns</option>
                    <option value="other" className="pricing-modal-option">Other / Uncategorized</option>
                  </select>
                </div>
                <div />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Discount Type</label>
                  <select
                    value={discountType}
                    onChange={(e) => {
                      setDiscountType(e.target.value as 'flat' | 'percent');
                    }}
                    className="w-full border rounded-xl px-4 py-2.5 text-xs outline-none transition-all cursor-pointer pricing-modal-input font-medium"
                  >
                    <option value="flat" className="pricing-modal-option">Direct Price Discount (Flat)</option>
                    <option value="percent" className="pricing-modal-option">Percentage Off (%)</option>
                  </select>
                </div>
                <div>
                  {discountType === 'flat' ? (
                    <>
                      <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Sale price after discount (INR, optional)</label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={discountPrice || ''}
                          onChange={(e) => setDiscountPrice(Number(e.target.value))}
                          placeholder="0 (no discount)"
                          className="w-full border rounded-xl pl-8 pr-4 py-2.5 text-xs outline-none transition-all pricing-modal-input font-medium"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Discount Percentage (%, Optional)</label>
                      <div className="relative">
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">%</span>
                        <input
                          type="number"
                          step="0.01"
                          value={discountPercent || ''}
                          onChange={(e) => setDiscountPercent(Number(e.target.value))}
                          placeholder="0 (no discount)"
                          max="100"
                          min="0"
                          className="w-full border rounded-xl pl-4 pr-8 py-2.5 text-xs outline-none transition-all pricing-modal-input font-medium"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Description</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief explanation of service scope..."
                    className="w-full h-[115px] border rounded-xl px-4 py-2.5 text-xs outline-none transition-all resize-none pricing-modal-input font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase mb-1.5 tracking-wider pricing-modal-label">Deliverables / Features</label>
                  <div className="flex gap-2 mb-3">
                    <input
                      value={newFeature}
                      onChange={(e) => setNewFeature(e.target.value)}
                      placeholder="Add package feature..."
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddFeature(); } }}
                      className="flex-1 border rounded-xl px-4 py-2.5 text-xs outline-none transition-all pricing-modal-input font-medium"
                    />
                    <button
                      type="button"
                      onClick={handleAddFeature}
                      className="px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs transition-all shadow-md hover:scale-[1.02]"
                    >
                      Add
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 max-h-[75px] overflow-y-auto pr-1">
                    {features.map((f, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-700 dark:text-purple-300 font-bold text-xs"
                      >
                        {f}
                        <button
                          type="button"
                          onClick={() => handleRemoveFeature(f)}
                          className="text-purple-500 hover:text-red-500 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-white/10">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-extrabold text-xs sm:text-sm disabled:opacity-60 shadow-[0_0_20px_rgba(147,51,234,0.3)] transition-all hover:scale-[1.01] cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <span>Save Service / Plan</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
