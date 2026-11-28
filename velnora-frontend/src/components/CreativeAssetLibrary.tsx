'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Download, Eye, History, Check, X, 
  ChevronLeft, ChevronRight, Loader2, FolderOpen, 
  FileText, Clock, AlertCircle, Play, Image as ImageIcon, Plus
} from 'lucide-react';
import { assetApi, Asset, getApiFileUrl } from '@/lib/api';
import UploadAssetModal from './UploadAssetModal';
import AssetDetailsDrawer from './AssetDetailsDrawer';

const CATEGORIES = [
  'All',
  'Posters',
  'Banners',
  'Logos',
  'Videos',
  'Social Posts',
  'Flyers',
  'Brochures',
  'Website Images',
  'Brand Assets',
  'Documents',
  'Presentations'
];

interface CreativeAssetLibraryProps {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
    role: string;
  };
  projects: any[];
  activeProjectId?: number | null;
  activeProjectName?: string | null;
}

export default function CreativeAssetLibrary({ token, user, projects, activeProjectId, activeProjectName }: CreativeAssetLibraryProps) {
  // Filters & State
  const [assets, setAssets] = useState<Asset[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const currentProjectId = activeProjectId ?? projects.find((project) => project.name === activeProjectName)?.id;
  const projectFilter = currentProjectId == null ? 'All' : String(currentProjectId);
  const [selectedProject, setSelectedProject] = useState(projectFilter);
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    setSelectedProject(projectFilter);
  }, [projectFilter]);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const limit = 8;

  // Modals & Action States
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
  const [historyAsset, setHistoryAsset] = useState<Asset | null>(null);
  const [historyList, setHistoryList] = useState<Asset[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadVersionAsset, setUploadVersionAsset] = useState<Asset | null>(null);
  const [uploadProjectId, setUploadProjectId] = useState<number | null>(null);
  const [showProjectPickerAlert, setShowProjectPickerAlert] = useState(false);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // reset to page 1 on new search
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  const handleDownload = async (a: Asset) => {
    try {
      await assetApi.downloadFile(token, a);
      await loadAssets();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to download asset.');
    }
  };

  const openAssetPreview = (asset: Asset) => {
    if (!historyAsset) {
      setPreviewAsset(asset);
      return;
    }

    setPreviewAsset(null);
    setHistoryAsset(null);
    window.setTimeout(() => setPreviewAsset(asset), 180);
  };

  // Load assets from API
  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters: any = {
        page,
        limit,
        search: debouncedSearch,
        category: selectedCategory === 'All' ? '' : selectedCategory,
        status: statusFilter === 'All' ? '' : statusFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
      };

      if (selectedProject !== 'All') {
        filters.project_id = parseInt(selectedProject, 10);
      }

      const res = await assetApi.list(token, filters);
      setAssets(res.assets || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to fetch creative assets.');
    } finally {
      setLoading(false);
    }
  }, [token, page, debouncedSearch, selectedCategory, selectedProject, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  // Load version history for a specific asset
  const viewVersionHistory = async (asset: Asset) => {
    setPreviewAsset(null);
    setHistoryAsset(asset);
    setLoadingHistory(true);
    setHistoryList([]);
    try {
      const rootId = asset.parent_id || asset.id;
      const res = await assetApi.list(token, {
        parent_id: rootId,
        limit: 100, // retrieve all versions
        sort_by: 'version',
        sort_order: 'desc'
      });
      setHistoryList(res.assets || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Handle Approve / Reject actions
  const handleStatusUpdate = async (id: number, status: 'approved' | 'rejected') => {
    setActionLoading(id);
    try {
      await assetApi.updateStatus(token, id, status);
      // Reload main assets list
      await loadAssets();
      // If version history is open, reload that too
      if (historyAsset && (historyAsset.id === id || historyAsset.parent_id === id)) {
        await viewVersionHistory(historyAsset);
      }
    } catch (err: any) {
      console.error(err);
      alert('Error updating status: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const getProjectName = (projectId: number) => {
    const proj = projects.find(p => p.id === projectId);
    return proj ? proj.name : `Project #${projectId}`;
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Videos':
        return <Play className="w-8 h-8 text-cyan-400" />;
      case 'Posters':
      case 'Banners':
      case 'Website Images':
        return <ImageIcon className="w-8 h-8 text-purple-400" />;
      default:
        return <FileText className="w-8 h-8 text-indigo-400" />;
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="portal-tab-panel portal-surface portal-asset-library">
      <div className="portal-asset-header">
        <div>
          <h2>Creative Asset Library</h2>
          <p>Browse files, designs, and other deliverables for your workspaces.</p>
        </div>
        {['employee', 'team', 'admin'].includes(user.role) && (
          <button
            type="button"
            className="portal-primary portal-asset-deliver"
            onClick={() => {
              setUploadProjectId(selectedProject === 'All' ? null : Number(selectedProject));
              setShowUploadModal(true);
            }}
          >
            <Plus size={17} aria-hidden="true" /> Deliver Asset
          </button>
        )}
      </div>

      <div className="portal-asset-filters" role="group" aria-label="Asset filters">
        <div className="portal-asset-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search deliverables"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search deliverables..."
            className="portal-field"
          />
        </div>

        <select
          aria-label="Filter by workspace"
          value={selectedProject}
          onChange={(event) => { setSelectedProject(event.target.value); setPage(1); }}
          className="portal-field portal-asset-workspace"
        >
          <option value="All">All Workspaces</option>
          {projects.map((project, index) => (
            <option key={index} value={project.id}>{project.name}</option>
          ))}
        </select>

        <div className="portal-asset-sort">
          <select
            aria-label="Sort assets by"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="portal-field"
          >
            <option value="created_at">Sort by Date</option>
            <option value="title">Sort by Title</option>
            <option value="category">Sort by Category</option>
            <option value="version">Sort by Version</option>
            <option value="status">Sort by Status</option>
          </select>
          <button
            type="button"
            className="portal-secondary"
            onClick={() => setSortOrder((order) => order === 'desc' ? 'asc' : 'desc')}
            aria-label={sortOrder === 'desc' ? 'Sort ascending' : 'Sort descending'}
          >
            <span aria-hidden="true">{sortOrder === 'desc' ? '↓ Desc' : '↑ Asc'}</span>
          </button>
        </div>
      </div>

      <div className="portal-case-categories" role="group" aria-label="Asset categories">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            className="portal-filter-chip"
            aria-pressed={selectedCategory === category}
            onClick={() => { setSelectedCategory(category); setPage(1); }}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Main Grid View */}
      {loading ? (
        // Grid Loading Skeletons
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-white/5 bg-white/5 h-[340px] p-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-full h-40 bg-white/5 rounded-xl" />
                <div className="h-4 bg-white/10 rounded w-2/3" />
                <div className="h-3 bg-white/5 rounded w-1/2" />
                <div className="h-10 bg-white/5 rounded w-full" />
              </div>
              <div className="h-8 bg-white/10 rounded w-full mt-4" />
            </div>
          ))}
        </div>
      ) : error ? (
        // Error State
        <div className="text-center py-12 bg-red-500/5 border border-red-500/10 rounded-2xl">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h3 className="text-md font-bold mb-1">Failed to load Creative Assets</h3>
          <p className="text-xs text-gray-400 mb-4">{error}</p>
          <button onClick={loadAssets} className="px-4 py-2 bg-red-600/30 text-red-200 hover:bg-red-600/40 text-xs font-bold rounded-xl transition-all">
            Retry Loading
          </button>
        </div>
      ) : assets.length === 0 ? (
        // Empty State
        <div className="glass-panel bg-[rgba(255,255,255,0.05)] border border-white/12 rounded-3xl p-10 text-center flex flex-col items-center justify-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-500/10">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h4 className="text-xs font-extrabold text-white light:text-slate-900">No Creative Deliverables Found</h4>
          <p className="text-[11px] text-gray-400 light:text-slate-600 max-w-xs">Deliverables appear here when they’re added to your workspace. Clear the filters to see more results.</p>
        </div>
      ) : (
        // Real Assets Grid
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {assets.map((asset, idx) => {
            const hasThumb = !!asset.thumbnail_url;
            return (
              <motion.div
                key={`asset-${asset.id ?? idx}-${idx}`}
                layoutId={`asset-card-${asset.id}`}
                className="group rounded-[16px] glass-panel bg-[rgba(255,255,255,0.06)] border border-white/12 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-[rgba(255,255,255,0.08)] hover:border-white/20 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.15)] hover:-translate-y-1 overflow-hidden flex flex-col justify-between h-[360px] transition-all duration-200"
                style={{
                  WebkitBackdropFilter: 'blur(20px) saturate(160%)',
                  backdropFilter: 'blur(20px) saturate(160%)',
                }}
              >
                {/* Visual Header */}
                <div className="relative h-40 bg-black/40 flex items-center justify-center overflow-hidden border-b border-white/5">
                  {hasThumb ? (
                    <img
                      src={getApiFileUrl(asset.thumbnail_url)}
                      alt={asset.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-950/40 to-cyan-950/20 flex flex-col items-center justify-center gap-2">
                      {getCategoryIcon(asset.category)}
                      <span className="text-[10px] text-gray-500 uppercase tracking-widest">{asset.category}</span>
                    </div>
                  )}

                  {/* Status Badge overlay */}
                  <div className="absolute top-3 left-3">
                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-wide shadow-md border ${
                      asset.status === 'approved'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : asset.status === 'rejected'
                        ? 'bg-red-500/10 border-red-500/20 text-red-400'
                        : 'bg-amber-500/10 border-amber-500/20 text-amber-400 animate-pulse'
                    }`}>
                      {asset.status}
                    </span>
                  </div>

                  {/* Version tag overlay */}
                  <div className="absolute top-3 right-3">
                    <span className="px-2 py-0.5 rounded bg-black/60 border border-white/10 text-white text-[9px] font-black">
                      v{asset.version}
                    </span>
                  </div>

                  {/* Hover Quick actions overlay */}
                  <div 
                    onClick={(e) => { e.stopPropagation(); openAssetPreview(asset); }}
                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-3 transition-opacity duration-300 cursor-pointer"
                  >
                    <button
                      onClick={(e) => { e.stopPropagation(); openAssetPreview(asset); }}
                      className="p-2.5 rounded-xl bg-purple-600 text-white hover:bg-purple-500 transition-colors shadow-lg"
                      title="Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {asset.download_url && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDownload(asset); }}
                        className="p-2.5 rounded-xl bg-cyan-600 text-white hover:bg-cyan-500 transition-colors shadow-lg"
                        title="Download Asset"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); viewVersionHistory(asset); }}
                      className="p-2.5 rounded-xl bg-white/10 text-white hover:bg-white/20 border border-white/10 transition-colors shadow-lg"
                      title="Version History"
                    >
                      <History className="w-4 h-4" />
                    </button>
                    {(user.role === 'employee' || user.role === 'team' || user.role === 'admin') && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setUploadVersionAsset(asset); }}
                        className="p-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 transition-colors shadow-lg"
                        title="Upload New Version"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Content Details */}
                <div 
                  onClick={() => openAssetPreview(asset)}
                  className="p-5 flex-1 flex flex-col justify-between cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-black uppercase text-cyan-400 tracking-wider">
                      {getProjectName(asset.project_id)}
                    </span>
                    <h4 className="font-bold text-white text-sm line-clamp-1 group-hover:text-purple-300 transition-colors">
                      {asset.title}
                    </h4>
                    <p className="text-gray-400 text-xs line-clamp-2 leading-relaxed h-8">
                      {asset.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Inline Action Row for Client Approval */}
                  {user.role === 'client' && asset.status === 'pending' ? (
                    <div className="flex gap-2 mt-4 pt-3 border-t border-white/5" onClick={(e) => e.stopPropagation()}>
                      <button
                        disabled={actionLoading === asset.id}
                        onClick={() => handleStatusUpdate(asset.id, 'approved')}
                        className="flex-1 py-1.5 rounded-lg border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/10 text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                      >
                        {actionLoading === asset.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" /> Approve
                          </>
                        )}
                      </button>
                      <button
                        disabled={actionLoading === asset.id}
                        onClick={() => handleStatusUpdate(asset.id, 'rejected')}
                        className="flex-1 py-1.5 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                      >
                        {actionLoading === asset.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <>
                            <X className="w-3.5 h-3.5" /> Reject
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    // Regular metadata
                    <div className="flex flex-col gap-1.5 mt-4 pt-3 border-t border-white/5 text-[10px] text-gray-500">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(asset.created_at).toLocaleDateString()}
                        </span>
                        <span className="font-semibold uppercase tracking-wider text-purple-400">
                          {asset.category}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[9px] text-gray-500">
                        <span>Uploaded By: <span className="text-gray-400">Agency Team</span></span>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-white/5 pt-6">
          <span className="text-xs text-gray-400">
            Showing <strong className="text-white">{assets.length}</strong> of <strong className="text-white">{total}</strong> deliverables
          </span>

          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="p-2 rounded-lg border border-white/10 bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-4 py-2 rounded-lg bg-black/40 border border-white/10 text-xs font-bold text-white flex items-center">
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page === totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="p-2 rounded-lg border border-white/10 bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── Asset Details Side Drawer ── */}
      {previewAsset && (
        <AssetDetailsDrawer
          token={token}
          user={user}
          asset={previewAsset}
          onClose={() => setPreviewAsset(null)}
          onStatusUpdated={loadAssets}
        />
      )}

      {/* ── Version History timeline modal ── */}
      <AnimatePresence>
        {historyAsset && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg p-8 rounded-3xl border border-white/10 bg-[#0e0725] text-white shadow-2xl relative"
            >
              <button 
                onClick={() => setHistoryAsset(null)}
                className="absolute top-6 right-6 text-gray-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>

              <span className="text-xs font-bold tracking-widest text-cyan-400 uppercase mb-1 block">Version Log</span>
              <h3 className="text-lg font-black mb-6 truncate">{historyAsset.title}</h3>

              {loadingHistory ? (
                <div className="flex flex-col items-center py-12">
                  <Loader2 className="w-8 h-8 text-purple-500 animate-spin mb-2" />
                  <span className="text-xs text-gray-400">Loading version log...</span>
                </div>
              ) : historyList.length === 0 ? (
                <p className="text-gray-500 text-xs text-center py-6">No historical records found.</p>
              ) : (
                <div className="max-h-[360px] overflow-y-auto pr-2 space-y-6 relative border-l border-white/10 pl-6 ml-2">
                  {historyList.map((ver, idx) => (
                    <div key={ver.id} className="relative group">
                      {/* Timeline dot */}
                      <div className={`absolute -left-[31px] top-1.5 w-2.5 h-2.5 rounded-full border-2 ${
                        idx === 0 
                          ? 'bg-purple-500 border-purple-400 ring-4 ring-purple-500/10' 
                          : 'bg-black border-white/20'
                      }`} />

                      <div className="p-4 rounded-xl bg-white/5 border border-white/5 group-hover:border-white/10 transition-colors">
                        <div className="flex items-center justify-between">
                          <h5 className="font-extrabold text-sm text-white flex items-center gap-1.5">
                            Version {ver.version}
                            {idx === 0 && (
                              <span className="text-[8px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded font-black uppercase">
                                Latest
                              </span>
                            )}
                          </h5>
                          <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${
                            ver.status === 'approved'
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                              : ver.status === 'rejected'
                              ? 'bg-red-500/10 border-red-500/20 text-red-400'
                              : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                          }`}>
                            {ver.status}
                          </span>
                        </div>

                        <p className="text-gray-400 text-xs mt-2 truncate">{ver.filename}</p>
                        <span className="text-[10px] text-gray-500 block mt-1">
                          Delivered {new Date(ver.created_at).toLocaleString()}
                        </span>

                        <div className="flex gap-3 mt-4 pt-3 border-t border-white/5">
                          <button
                            type="button"
                            onClick={() => openAssetPreview(ver)}
                            className="text-[10px] font-black text-purple-300 hover:text-purple-200 transition-colors flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> Preview
                          </button>

                          {ver.download_url && (
                            <button
                              type="button"
                              onClick={() => handleDownload(ver)}
                              className="text-[10px] font-black text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" /> Download File
                            </button>
                          )}

                          {ver.status === 'pending' && user.role === 'client' && (
                            <div className="flex gap-2 ml-auto">
                              <button
                                disabled={actionLoading === ver.id}
                                onClick={() => handleStatusUpdate(ver.id, 'approved')}
                                className="text-[9px] text-emerald-400 hover:underline font-bold"
                              >
                                Approve
                              </button>
                              <button
                                disabled={actionLoading === ver.id}
                                onClick={() => handleStatusUpdate(ver.id, 'rejected')}
                                className="text-[9px] text-red-400 hover:underline font-bold"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}

        {/* Upload Asset Modal — project picker is inside the modal when no project pre-selected */}
        {showUploadModal && (
          <UploadAssetModal
            token={token}
            projectId={uploadProjectId && uploadProjectId > 0 ? uploadProjectId : undefined}
            projects={projects}
            onClose={() => { setShowUploadModal(false); setUploadProjectId(null); }}
            onSuccess={() => {
              loadAssets();
              setShowUploadModal(false);
              setUploadProjectId(null);
            }}
          />
        )}

        {/* Upload Version Modal */}
        {uploadVersionAsset && (
          <UploadAssetModal
            token={token}
            projectId={uploadVersionAsset.project_id}
            parentId={uploadVersionAsset.parent_id || uploadVersionAsset.id}
            parentTitle={uploadVersionAsset.title}
            parentCategory={uploadVersionAsset.category}
            onClose={() => setUploadVersionAsset(null)}
            onSuccess={() => {
              loadAssets();
              setUploadVersionAsset(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
