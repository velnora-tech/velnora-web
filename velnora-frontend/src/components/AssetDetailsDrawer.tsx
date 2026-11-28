'use client';
import { useState, useEffect, useRef } from 'react';
import { 
  X, Download, Eye, Clock, MessageSquare, Send, Paperclip, 
  Trash2, Loader2, Sparkles, AlertCircle, FileText, Check, File
} from 'lucide-react';
import { assetApi, commentApi, Asset, CreativeComment, getApiFileUrl } from '@/lib/api';
import { useLenis } from 'lenis/react';

interface AssetDetailsDrawerProps {
  token: string;
  user: any;
  asset: Asset;
  onClose: () => void;
  onStatusUpdated?: () => void;
}

export default function AssetDetailsDrawer({ token, user, asset: initialAsset, onClose, onStatusUpdated }: AssetDetailsDrawerProps) {
  const [asset, setAsset] = useState<Asset>(initialAsset);
  const [versions, setVersions] = useState<Asset[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);

  // Comments State
  const [comments, setComments] = useState<CreativeComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);

  const commentsEndRef = useRef<HTMLDivElement>(null);

  // Load Asset Versions
  const loadVersions = async () => {
    setLoadingVersions(true);
    try {
      const parentId = asset.parent_id || asset.id;
      const res = await assetApi.list(token, { parent_id: parentId });
      setVersions(res.assets || []);
    } catch (err) {
      console.error('Failed to load version history:', err);
    } finally {
      setLoadingVersions(false);
    }
  };

  // Load Comments
  const loadComments = async () => {
    setLoadingComments(true);
    try {
      const res = await commentApi.listForAsset(token, asset.id);
      setComments(res || []);
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoadingComments(false);
    }
  };

  useEffect(() => {
    setAsset(initialAsset);
  }, [initialAsset]);

  useEffect(() => {
    loadVersions();
    loadComments();
  }, [asset.id]);

  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    lenis.stop();
    return () => { lenis.start(); };
  }, [lenis]);

  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  const handleDownload = async (a: Asset) => {
    try {
      await assetApi.downloadFile(token, a);
      setAsset(prev => prev.id === a.id ? { ...prev, download_count: (prev.download_count || 0) + 1 } : prev);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to download asset.');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() && !attachment) return;

    setSubmittingComment(true);
    try {
      const formData = new FormData();
      formData.append('message', newComment);
      if (attachment) {
        formData.append('attachment', attachment);
      }

      await commentApi.addForAsset(token, asset.id, formData);
      setNewComment('');
      setAttachment(null);
      loadComments();
    } catch (err) {
      console.error('Failed to post comment:', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleStatusUpdate = async (status: 'approved' | 'rejected') => {
    try {
      await assetApi.updateStatus(token, asset.id, status);
      setAsset(prev => ({ ...prev, status }));
      if (onStatusUpdated) onStatusUpdated();
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const isVideo = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    return ext && ['mp4', 'webm', 'ogg', 'mov'].includes(ext);
  };

  const isImage = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    return ext && ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext);
  };

  return (
    <div
      className="fixed inset-y-0 right-0 z-[1000] w-full max-w-2xl bg-[#0b051f] border-l border-purple-500/20 shadow-2xl flex flex-col backdrop-blur-md dark-modal-override"
      onWheel={e => e.stopPropagation()}
      onTouchMove={e => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-white/5 bg-white/5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-400" />
          <h2 className="text-lg font-extrabold text-white truncate max-w-sm">{asset.title}</h2>
          <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 text-[10px] uppercase font-bold tracking-wider">
            v{asset.version}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-full border border-white/10 hover:border-white/20 hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Drawer Body Scroll */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
        {/* Large Preview */}
        <div className="relative aspect-video rounded-2xl overflow-hidden bg-black/40 border border-white/5 flex items-center justify-center">
          {asset.preview_url ? (
            isVideo(asset.filename) ? (
              <video
                src={getApiFileUrl(asset.preview_url)}
                controls
                className="w-full h-full object-contain"
              />
            ) : isImage(asset.filename) ? (
              <img
                src={getApiFileUrl(asset.preview_url)}
                alt={asset.title}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-center p-6">
                <FileText className="w-16 h-16 text-purple-500/50 mx-auto mb-3 animate-pulse" />
                <p className="text-sm font-semibold text-gray-300">File Preview Available</p>
                <a
                  href={getApiFileUrl(asset.preview_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs text-cyan-400 hover:underline"
                >
                  Open in New Tab
                </a>
              </div>
            )
          ) : (
            <div className="text-center">
              <FileText className="w-12 h-12 text-gray-600 mx-auto mb-2" />
              <p className="text-xs text-gray-500">No Preview File Uploaded</p>
            </div>
          )}

          {/* Quick Info Overlay */}
          <div className="absolute bottom-3 left-3 px-3 py-1 bg-black/70 backdrop-blur-md rounded-lg border border-white/10 text-[10px] text-gray-400">
            {asset.category}
          </div>
        </div>

        {/* Action Controls (Approvals for Clients, Admin indicators) */}
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-white/5 border border-white/5">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">Approval Status:</span>
            <span className={`px-2.5 py-1 rounded-xl text-[10px] uppercase font-bold tracking-wider ${
              asset.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/10' :
              asset.status === 'rejected' ? 'bg-red-500/20 text-red-400 border border-red-500/10' :
              'bg-amber-500/20 text-amber-400 border border-amber-500/10'
            }`}>
              {asset.status === 'rejected' ? 'needs revision' : asset.status}
            </span>
          </div>

          <button
            onClick={() => handleDownload(asset)}
            className="ml-auto px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-md"
          >
            <Download className="w-4 h-4" /> Download
          </button>

          {asset.status === 'pending' && user.role === 'client' && (
            <div className="flex gap-2">
              <button
                onClick={() => handleStatusUpdate('approved')}
                className="px-3 py-2 rounded-xl border border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-400 text-xs font-bold transition-all"
              >
                Approve
              </button>
              <button
                onClick={() => handleStatusUpdate('rejected')}
                className="px-3 py-2 rounded-xl border border-red-500/30 hover:bg-red-500/10 text-red-400 text-xs font-bold transition-all"
              >
                Reject
              </button>
            </div>
          )}
        </div>

        {/* Details Grid */}
        <div className="space-y-4">
          <h3 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest">Metadata &amp; Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/5">
              <span className="block text-[10px] text-gray-400 font-semibold mb-1">Dimensions</span>
              <span className="text-xs text-white font-bold">{asset.dimensions || 'N/A'}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/5">
              <span className="block text-[10px] text-gray-400 font-semibold mb-1">File Size</span>
              <span className="text-xs text-white font-bold">
                {asset.file_size ? formatBytes(asset.file_size) : '0 Bytes'}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/5">
              <span className="block text-[10px] text-gray-400 font-semibold mb-1">Downloads</span>
              <span className="text-xs text-white font-bold">{asset.download_count || 0}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/5">
              <span className="block text-[10px] text-gray-400 font-semibold mb-1">Uploaded At</span>
              <span className="text-xs text-white font-bold">{new Date(asset.created_at).toLocaleDateString()}</span>
            </div>
          </div>

          <div>
            <span className="block text-[10px] text-gray-400 font-semibold mb-1.5">Description</span>
            <p className="text-xs text-gray-300 leading-relaxed bg-white/5 border border-white/5 p-3.5 rounded-xl">
              {asset.description || 'No description provided.'}
            </p>
          </div>

          {asset.tags && (
            <div>
              <span className="block text-[10px] text-gray-400 font-semibold mb-1.5">Tags</span>
              <div className="flex flex-wrap gap-1.5">
                {asset.tags.split(',').map((tag, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-[10px] text-gray-400 font-semibold">
                    #{tag.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Version History Timeline */}
        <div className="space-y-4 pt-4 border-t border-white/5">
          <h3 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest">Version Progression</h3>
          {loadingVersions ? (
            <div className="flex justify-center p-4">
              <Loader2 className="w-5 h-5 text-purple-500 animate-spin" />
            </div>
          ) : versions.length <= 1 ? (
            <p className="text-[11px] text-gray-500">Initial version delivered. No version history available.</p>
          ) : (
            <div className="space-y-3 pl-2 border-l border-white/10">
              {versions.map((ver) => (
                <div key={ver.id} className="relative flex items-center justify-between gap-4 pl-4 py-1 group">
                  <div className="absolute left-[-5px] w-2.5 h-2.5 rounded-full bg-purple-500 border border-black shadow" />
                  <div>
                    <span className="text-xs font-bold text-white">Version {ver.version}</span>
                    <span className="text-[10px] text-gray-500 ml-2">{new Date(ver.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDownload(ver)}
                      className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                      title="Download version"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    {ver.id !== asset.id && (
                      <button
                        onClick={() => setAsset(ver)}
                        className="text-[10px] text-cyan-400 hover:underline"
                      >
                        View
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comments/Chat Section */}
        <div className="space-y-4 pt-4 border-t border-white/5 flex flex-col max-h-[300px]">
          <h3 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4" /> Discussion Board
          </h3>

          <div className="flex-1 overflow-y-auto space-y-3 p-3 rounded-2xl bg-black/40 border border-white/5 min-h-[150px] max-h-[220px] scrollbar-thin">
            {loadingComments ? (
              <div className="flex justify-center p-6">
                <Loader2 className="w-5 h-5 text-purple-500 animate-spin" />
              </div>
            ) : comments.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-xs text-gray-500">No messages posted yet. Start the conversation!</p>
              </div>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className={`flex flex-col max-w-[85%] p-3 rounded-2xl text-xs ${
                    c.sender_id === user.id
                      ? 'bg-purple-600/30 border border-purple-500/20 self-end ml-auto'
                      : 'bg-white/5 border border-white/5 self-start mr-auto'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-gray-200">{c.sender_name}</span>
                    <span className="text-[8px] uppercase tracking-wider text-purple-400 font-bold px-1.5 py-0.5 rounded bg-purple-500/10">
                      {c.sender_role}
                    </span>
                    <span className="text-[8px] text-gray-500 font-mono ml-auto">
                      {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-gray-300 leading-relaxed font-medium">{c.message}</p>

                  {c.attachment_url && (
                    <a
                      href={getApiFileUrl(c.attachment_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 p-1.5 rounded-lg bg-black/40 border border-white/10 flex items-center gap-1.5 text-[10px] text-cyan-400 hover:underline"
                    >
                      <File className="w-3.5 h-3.5" />
                      <span className="truncate max-w-[150px]">{c.attachment_name}</span>
                    </a>
                  )}
                </div>
              ))
            )}
            <div ref={commentsEndRef} />
          </div>

          <form onSubmit={handleAddComment} className="flex gap-2 items-center">
            <div className="relative flex-1">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Type your message..."
                disabled={submittingComment}
                className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white text-xs focus:outline-none focus:border-purple-500 transition-colors"
              />
              <label className="absolute right-3 top-2.5 cursor-pointer text-gray-400 hover:text-white transition-colors">
                <input
                  type="file"
                  onChange={(e) => {
                    if (e.target.files) setAttachment(e.target.files[0]);
                  }}
                  className="hidden"
                />
                <Paperclip className={`w-4 h-4 ${attachment ? 'text-purple-400' : ''}`} />
              </label>
            </div>

            <button
              type="submit"
              disabled={submittingComment || (!newComment.trim() && !attachment)}
              className="p-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white transition-all disabled:opacity-50 disabled:hover:bg-purple-600"
            >
              {submittingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>

          {attachment && (
            <div className="text-[10px] text-gray-400 flex items-center gap-1.5 pl-1.5 bg-white/5 border border-white/5 py-1 px-2.5 rounded-lg">
              <File className="w-3 h-3 text-purple-400" />
              <span className="truncate max-w-sm">{attachment.name}</span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="ml-auto text-red-400 hover:text-red-300"
              >
                Remove
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
