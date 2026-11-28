'use client';
import { useState, useEffect, useRef } from 'react';
import { X, Loader2, Sparkles, Upload, File } from 'lucide-react';
import { creativeRequestApi } from '@/lib/api';
import { useLenis } from 'lenis/react';

const SERVICE_TYPES = [
  'Banner', 'Poster', 'Logo', 'Social Media Post', 'Carousel',
  'Reel', 'Video', 'Landing Page', 'Website Design', 'Flyer',
  'Brochure', 'Email Template', 'Presentation', 'Product Packaging', 'Other'
];

const PLATFORMS = [
  'Instagram', 'Facebook', 'LinkedIn', 'YouTube', 'Google Ads',
  'Website', 'WhatsApp', 'Print'
];

interface CreativeRequestModalProps {
  token: string;
  projects: any[];
  defaultProjectId?: number | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreativeRequestModal({ token, projects, defaultProjectId, onClose, onSuccess }: CreativeRequestModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [projectId, setProjectId] = useState<number>(defaultProjectId || 0);
  const [modalProjects, setModalProjects] = useState<any[]>(projects || []);

  useEffect(() => {
    if (projects && projects.length > 0) {
      setModalProjects(projects);
      if (defaultProjectId && projects.some((p: any) => p.id === defaultProjectId)) {
        setProjectId(defaultProjectId);
      } else if (!projectId || projectId === 0) {
        setProjectId(projects[0].id);
      }
    }
  }, [projects, defaultProjectId]);

  useEffect(() => {
    if (token) {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      fetch(`${API_BASE}/projects`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data) && data.length > 0) {
            setModalProjects(data);
            if (defaultProjectId && data.some((p: any) => p.id === defaultProjectId)) {
              setProjectId(defaultProjectId);
            } else if (!projectId || projectId === 0) {
              setProjectId(data[0].id);
            }
          }
        })
        .catch(err => console.error('Failed to load modal projects:', err));
    }
  }, [token, defaultProjectId]);

  useEffect(() => {
    if (defaultProjectId) {
      setProjectId(defaultProjectId);
    } else if ((!projectId || projectId === 0) && modalProjects && modalProjects.length > 0) {
      setProjectId(modalProjects[0].id);
    }
  }, [defaultProjectId, modalProjects]);
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [deadline, setDeadline] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [dimensions, setDimensions] = useState('');
  const [referenceLinks, setReferenceLinks] = useState('');
  const [expectedDeliverables, setExpectedDeliverables] = useState('');
  const [brandGuidelines, setBrandGuidelines] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) {
      setError('Title is required');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('service_type', serviceType);
      formData.append('project_id', String(projectId));
      formData.append('priority', priority);
      formData.append('deadline', deadline);
      formData.append('target_audience', targetAudience);
      formData.append('platform', platform);
      formData.append('dimensions', dimensions);
      formData.append('reference_links', referenceLinks);
      formData.append('expected_deliverables', expectedDeliverables);
      formData.append('brand_guidelines', brandGuidelines);

      selectedFiles.forEach((file) => {
        formData.append('references', file);
      });

      await creativeRequestApi.create(token, formData);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  // Stop Lenis smooth scroll while modal is open so wheel events go to the modal overlay
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    lenis.stop();
    return () => { lenis.start(); };
  }, [lenis]);

  return (
    <div
      className="fixed inset-0 z-[1000] overflow-y-auto"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.65)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
      onWheel={e => e.stopPropagation()}
      onTouchMove={e => e.stopPropagation()}
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div className="flex min-h-full items-center justify-center p-4 sm:p-6 py-12">
      <div
        className="pricing-modal relative z-10 w-full max-w-3xl rounded-3xl shadow-2xl backdrop-blur-xl my-auto border border-purple-500/30"
        onClick={e => e.stopPropagation()}
      >
        {/* Glow */}
        <div className="absolute top-[-50px] right-[-50px] w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="px-6 md:px-8 pt-6 md:pt-8 pb-4 border-b pricing-modal-border shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <h2 className="text-xl md:text-2xl font-black pricing-modal-title">Request New Creative</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-gray-400 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-6 md:px-8 py-6">
        {error && (
          <div className="p-3 mb-6 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Title */}
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-wider mb-2">Request Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Q3 Instagram Promo Carousel"
                required
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors"
              />
            </div>

            {/* Service Type */}
            <div>
              <label className="block text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider mb-2">Service Type</label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors cursor-pointer"
              >
                {SERVICE_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Project */}
            <div>
              <label className="block text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider mb-2">Campaign / Project</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(parseInt(e.target.value, 10))}
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors cursor-pointer font-semibold"
              >
                {modalProjects && modalProjects.length > 0 && modalProjects.map((proj, idx) => (
                  <option key={`proj-modal-opt-${proj.id ?? idx}-${idx}`} value={proj.id}>
                    📁 {proj.name}
                  </option>
                ))}
                <option value={0}>⚙️ General Campaign / Workspace</option>
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider mb-2">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors cursor-pointer"
              >
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🟠 High</option>
                <option value="urgent">🔴 Urgent</option>
              </select>
            </div>

            {/* Deadline */}
            <div>
              <label className="block text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider mb-2">Target Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider mb-2">Design Brief &amp; Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline what needs to be created, key messages, copy text, etc..."
              className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Target Audience */}
            <div>
              <label className="block text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider mb-2">Target Audience</label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g. Gen Z, Tech Professionals"
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors"
              />
            </div>

            {/* Platform */}
            <div>
              <label className="block text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider mb-2">Target Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors cursor-pointer"
              >
                {PLATFORMS.map((plat) => (
                  <option key={plat} value={plat}>{plat}</option>
                ))}
              </select>
            </div>

            {/* Dimensions */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-wider mb-2">Size / Dimensions</label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="e.g. 1080x1350 (4:5 Portrait)"
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors"
              />
            </div>

            {/* Reference Links */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-wider mb-2">Reference Links</label>
              <input
                type="text"
                value={referenceLinks}
                onChange={(e) => setReferenceLinks(e.target.value)}
                placeholder="e.g. Pinterest board, competitor links"
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors"
              />
            </div>

            {/* Expected Deliverables */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-wider mb-2">Expected Deliverables</label>
              <input
                type="text"
                value={expectedDeliverables}
                onChange={(e) => setExpectedDeliverables(e.target.value)}
                placeholder="e.g. PNG + source PSD file"
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors"
              />
            </div>

            {/* Brand Guidelines */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-wider mb-2">Brand Guidelines / Notes</label>
              <input
                type="text"
                value={brandGuidelines}
                onChange={(e) => setBrandGuidelines(e.target.value)}
                placeholder="e.g. Use dark theme brand primary colors only"
                className="w-full px-4 py-3 rounded-xl text-sm pricing-modal-input outline-none transition-colors"
              />
            </div>
          </div>

          {/* Reference Images Upload */}
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-wider mb-2">Upload Reference Images / Files</label>
            <div className="relative border border-dashed border-slate-300 dark:border-white/10 hover:border-purple-500/50 rounded-2xl p-6 bg-slate-50 dark:bg-white/5 flex flex-col items-center justify-center transition-all cursor-pointer">
              <input
                type="file"
                multiple
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <Upload className="w-8 h-8 text-slate-400 dark:text-gray-400 mb-2" />
              <p className="text-slate-700 dark:text-gray-300 text-xs font-medium">Drag &amp; drop reference files here, or browse files</p>
              <p className="text-[10px] text-slate-500 dark:text-gray-500 mt-1">PNG, JPG, PDF (Max 50MB combined)</p>
            </div>

            {selectedFiles.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {selectedFiles.map((file, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-2 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/5 text-xs text-slate-700 dark:text-gray-300">
                    <File className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                    <span className="truncate">{file.name}</span>
                    <span className="ml-auto text-[10px] text-slate-500 dark:text-gray-500 font-mono">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-slate-200 dark:border-white/5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-gray-300 text-xs font-bold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-purple-900/30"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                </>
              ) : (
                'Submit Creative Brief'
              )}
            </button>
          </div>
        </form>
        </div>
      </div>
      </div>
    </div>
  );
}
