'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Loader2, Plus, Upload, X, ChevronDown } from 'lucide-react';
import { assetApi } from '@/lib/api';
import { useLenis } from 'lenis/react';

const CATEGORIES = [
  'Posters', 'Banners', 'Logos', 'Videos', 'Social Posts',
  'Flyers', 'Brochures', 'Website Images', 'Brand Assets',
];

interface UploadAssetModalProps {
  token: string;
  /** If supplied the project selector is hidden and this is used directly. */
  projectId?: number;
  projects?: { id: number; name: string }[];   // all projects list (for picker)
  parentId?: number | null;
  onClose: () => void;
  onSuccess: () => void;
  parentTitle?: string;
  parentCategory?: string;
}

export default function UploadAssetModal({
  token,
  projectId: initialProjectId,
  projects = [],
  parentId,
  onClose,
  onSuccess,
  parentTitle,
  parentCategory,
}: UploadAssetModalProps) {
  const [title, setTitle]       = useState(parentTitle ? `Update: ${parentTitle}` : '');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(parentCategory || 'Brand Assets');
  const [chosenProjectId, setChosenProjectId] = useState<number>(
    initialProjectId ?? projects[0]?.id ?? 0
  );

  const [file, setFile]           = useState<File | null>(null);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [preview, setPreview]     = useState<File | null>(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [mounted, setMounted]     = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Stop Lenis smooth scroll while modal is open so wheel events go to the overlay
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    lenis.stop();
    return () => { lenis.start(); };
  }, [lenis]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { setError('Please select the main deliverable file.'); return; }
    if (!chosenProjectId || chosenProjectId <= 0) {
      setError('Please select a client workspace / project.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (thumbnail) formData.append('thumbnail', thumbnail);
      if (preview)   formData.append('preview', preview);
      formData.append('title', title || file.name);
      formData.append('description', description);
      formData.append('category', category);
      if (parentId) formData.append('parent_id', String(parentId));

      await assetApi.upload(token, chosenProjectId, formData);
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to upload creative asset.');
    } finally {
      setLoading(false);
    }
  };

  const showProjectPicker = !initialProjectId && projects.length > 0;

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] overflow-y-auto dark-modal-override"
      style={{ backgroundColor: 'rgba(5, 0, 15, 0.85)', backdropFilter: 'blur(10px)' }}
      onWheel={e => e.stopPropagation()}
      onTouchMove={e => e.stopPropagation()}
    >
      {/* Backdrop close */}
      <div className="fixed inset-0" onClick={onClose} />

      <div className="flex min-h-full items-start justify-center p-4 py-6 sm:p-6">
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: -16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: -16 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="relative z-10 flex max-h-[calc(100vh-3rem)] w-full max-w-lg flex-col rounded-3xl border border-purple-500/20 bg-[#0e0725] text-white shadow-2xl dark-modal-override"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-7 pt-7 pb-4 border-b border-white/6">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-cyan-400 uppercase block mb-0.5">
              {parentId ? 'Upload New Version' : 'Workspace Delivery'}
            </span>
            <h3 className="text-xl font-black">
              {parentId ? 'Upload Updated Version' : 'Deliver Creative Asset'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full border border-white/10 hover:border-white/25 hover:bg-white/8 text-gray-400 hover:text-white transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable form body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-7 py-5">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl mb-4">
              {error}
            </div>
          )}

          <form id="upload-form" onSubmit={handleSubmit} className="space-y-4 text-sm text-gray-300">

            {/* Project picker — only shown when no project pre-selected */}
            {showProjectPicker && (
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">
                  Client Workspace / Project *
                </label>
                <div className="relative">
                  <select
                    required
                    value={chosenProjectId}
                    onChange={e => setChosenProjectId(parseInt(e.target.value, 10))}
                    className="w-full appearance-none bg-black/40 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 pr-9 text-xs text-white outline-none"
                  >
                    <option value={0} disabled>Select a project…</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id} className="bg-[#0e0725]">{p.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-gray-500 pointer-events-none" />
                </div>
                <p className="text-[10px] text-gray-600 mt-1">
                  Asset will be visible only to the client linked to this project.
                </p>
              </div>
            )}

            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Asset Title *</label>
              <input
                required
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Meta Ads Banner V2"
                className="w-full bg-black/40 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-xs text-white outline-none"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Description / Design Notes</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={3}
                placeholder="Design links, instructions, typography notes..."
                className="w-full bg-black/40 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-xs text-white outline-none resize-none"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Asset Category *</label>
              <div className="relative">
                <select
                  required
                  disabled={!!parentCategory}
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full appearance-none bg-black/40 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 pr-9 text-xs text-white outline-none"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat} className="bg-[#0e0725]">{cat}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-gray-500 pointer-events-none" />
              </div>
            </div>

            {/* Files */}
            <div className="space-y-3 pt-2 border-t border-white/5">
              {/* Main file */}
              <div>
                <label className="flex items-center justify-between text-xs font-bold text-gray-400 uppercase mb-1.5">
                  <span>Main File *</span>
                  <span className="text-[10px] text-purple-400 font-normal normal-case">Original deliverable</span>
                </label>
                <div className="relative border border-dashed border-white/10 hover:border-purple-500/40 rounded-xl p-4 text-center bg-black/20 transition-colors cursor-pointer">
                  <input
                    required={!parentId}
                    type="file"
                    onChange={e => {
                      if (e.target.files && e.target.files.length > 0) {
                        setFile(e.target.files[0]);
                        if (!title && !parentTitle) setTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ''));
                      }
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <Upload className="w-5 h-5 text-gray-500 mx-auto mb-1" />
                  <span className={`text-xs block truncate ${file ? 'text-purple-300 font-semibold' : 'text-gray-400'}`}>
                    {file ? file.name : 'Select file (ZIP, PNG, MP4, PDF...)'}
                  </span>
                </div>
              </div>

              {/* Thumbnail */}
              <div>
                <label className="flex items-center justify-between text-xs font-bold text-gray-400 uppercase mb-1.5">
                  <span>Thumbnail (Optional)</span>
                  <span className="text-[10px] text-cyan-400 font-normal normal-case">Card preview image</span>
                </label>
                <div className="relative border border-dashed border-white/10 hover:border-cyan-500/30 rounded-xl p-4 text-center bg-black/20 transition-colors cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e => e.target.files && setThumbnail(e.target.files[0])}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <Upload className="w-5 h-5 text-gray-500 mx-auto mb-1" />
                  <span className={`text-xs block truncate ${thumbnail ? 'text-cyan-300 font-semibold' : 'text-gray-400'}`}>
                    {thumbnail ? thumbnail.name : 'JPEG / PNG cover photo'}
                  </span>
                </div>
              </div>

              {/* Preview media */}
              <div>
                <label className="flex items-center justify-between text-xs font-bold text-gray-400 uppercase mb-1.5">
                  <span>Preview Media (Optional)</span>
                  <span className="text-[10px] text-gray-500 font-normal normal-case">Shown in lightbox</span>
                </label>
                <div className="relative border border-dashed border-white/10 hover:border-white/20 rounded-xl p-4 text-center bg-black/20 transition-colors cursor-pointer">
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={e => e.target.files && setPreview(e.target.files[0])}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <Upload className="w-5 h-5 text-gray-500 mx-auto mb-1" />
                  <span className={`text-xs block truncate ${preview ? 'text-green-300 font-semibold' : 'text-gray-400'}`}>
                    {preview ? preview.name : 'Image or video preview'}
                  </span>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Fixed footer */}
        <div className="shrink-0 px-7 py-5 border-t border-white/6">
          <button
            type="submit"
            form="upload-form"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 font-bold text-xs flex items-center justify-center gap-1.5 text-white disabled:opacity-50 transition-all hover:shadow-lg hover:from-purple-500 hover:to-cyan-400"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Uploading to workspace…</>
            ) : (
              <><Plus className="w-4 h-4" /> Save & Deliver Asset</>
            )}
          </button>
        </div>
      </motion.div>
      </div>
    </div>,
    document.body
  );
}
