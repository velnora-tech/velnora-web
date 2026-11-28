'use client';

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Copy, CheckCheck, ChevronDown, ChevronUp,
  Clock, Hash, Loader2, AlertCircle, History, X, MessageCircle,
} from 'lucide-react';
import { CaptionGenerationError, socialCaptionApi, type SocialCaptionResult, type SocialCaption } from '@/lib/api';

// ── Custom platform SVG icons (lucide-react doesn't ship Instagram/LinkedIn/Facebook) ──

function IgIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
    </svg>
  );
}

function LiIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  );
}

function FbIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  );
}

// ── Platform config ─────────────────────────────────────────────────────────

const PLATFORMS = [
  {
    key: 'instagram' as const,
    label: 'Instagram',
    Icon: IgIcon,
    gradient: 'from-rose-500 via-fuchsia-500 to-orange-400',
    glow: 'shadow-rose-500/20',
    border: 'border-rose-500/20',
    bg: 'bg-rose-500/[0.06]',
    pill: 'bg-rose-500/15 text-rose-300 border border-rose-500/20 hover:bg-rose-500/25',
    badgeText: 'text-rose-400',
  },
  {
    key: 'linkedin' as const,
    label: 'LinkedIn',
    Icon: LiIcon,
    gradient: 'from-sky-500 to-blue-600',
    glow: 'shadow-sky-500/20',
    border: 'border-sky-500/20',
    bg: 'bg-sky-500/[0.06]',
    pill: 'bg-sky-500/15 text-sky-300 border border-sky-500/20 hover:bg-sky-500/25',
    badgeText: 'text-sky-400',
  },
  {
    key: 'facebook' as const,
    label: 'Facebook',
    Icon: FbIcon,
    gradient: 'from-blue-500 to-indigo-600',
    glow: 'shadow-blue-500/20',
    border: 'border-blue-500/20',
    bg: 'bg-blue-500/[0.06]',
    pill: 'bg-blue-500/15 text-blue-300 border border-blue-500/20 hover:bg-blue-500/25',
    badgeText: 'text-blue-400',
  },
  {
    key: 'whatsapp' as const,
    label: 'WhatsApp',
    Icon: MessageCircle,
    gradient: 'from-emerald-500 to-green-600',
    glow: 'shadow-emerald-500/20',
    border: 'border-emerald-500/20',
    bg: 'bg-emerald-500/[0.06]',
    pill: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 hover:bg-emerald-500/25',
    badgeText: 'text-emerald-400',
  },
] as const;

// ── Toast utility ────────────────────────────────────────────────────────────

function useToast() {
  const [toast, setToast] = useState<{ msg: string; key: number } | null>(null);
  const show = useCallback((msg: string) => {
    setToast({ msg, key: Date.now() });
    setTimeout(() => setToast(null), 2200);
  }, []);
  return { toast, show };
}

// ── Copy button ──────────────────────────────────────────────────────────────

function CopyBtn({ text, label = 'Copy', small }: { text: string; label?: string; small?: boolean }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      onClick={handleCopy}
      className={`flex items-center gap-1.5 rounded-lg border font-semibold transition-all ${
        small
          ? 'px-2.5 py-1 text-[10px]'
          : 'px-3 py-1.5 text-xs'
      } ${
        copied
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
          : 'border-white/10 bg-white/[0.05] text-gray-400 hover:border-white/20 hover:text-gray-200'
      }`}
      title={label}
    >
      {copied ? <CheckCheck className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {copied ? 'Copied!' : label}
    </button>
  );
}

// ── Platform card ────────────────────────────────────────────────────────────

function PlatformCard({
  platform,
  data,
  index,
}: {
  platform: (typeof PLATFORMS)[number];
  data: { caption: string; hashtags: string[] };
  index: number;
}) {
  const { Icon, label, gradient, glow, border, bg, pill, badgeText } = platform;
  const [expanded, setExpanded] = useState(true);
  const fullText = data.caption + (data.hashtags.length ? '\n\n' + data.hashtags.join(' ') : '');

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.35, ease: 'easeOut' }}
      className={`rounded-2xl border ${border} ${bg} backdrop-blur-sm overflow-hidden`}
    >
      {/* Card header */}
      <div className="px-5 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center bg-gradient-to-br ${gradient} shadow-lg ${glow} shrink-0`}>
            <Icon className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-white">{label}</div>
            <div className={`text-[10px] font-bold uppercase tracking-wider ${badgeText}`}>
              {data.hashtags.length} tag{data.hashtags.length !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <CopyBtn text={fullText} label="Copy All" small />
          <button
            onClick={() => setExpanded(v => !v)}
            className="p-1.5 rounded-lg border border-white/10 text-gray-500 hover:text-gray-300 transition-colors"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-4 space-y-3.5">
              {/* Caption body */}
              <div className="relative group">
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <CopyBtn text={data.caption} label="Copy" small />
                </div>
                <pre className="whitespace-pre-wrap font-sans text-sm text-gray-200 light:text-slate-900 font-medium leading-relaxed bg-black/20 light:bg-white/85 rounded-xl p-4 border border-white/[0.05] light:border-purple-500/25 select-text pr-20">
                  {data.caption}
                </pre>
              </div>

              {/* Hashtag pills */}
              {data.hashtags.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Hash className="w-3 h-3 text-gray-500" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Hashtags</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {data.hashtags.map((tag, i) => {
                      const display = tag.startsWith('#') ? tag : `#${tag}`;
                      return (
                        <button
                          key={i}
                          onClick={() => navigator.clipboard.writeText(display)}
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-all ${pill}`}
                          title="Click to copy"
                        >
                          {display}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── History panel ────────────────────────────────────────────────────────────

function HistoryPanel({
  token,
  onRestore,
  onClose,
}: {
  token: string;
  onRestore: (c: SocialCaption) => void;
  onClose: () => void;
}) {
  const [history, setHistory] = useState<SocialCaption[]>([]);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    socialCaptionApi.list(token, 1, 30)
      .then(res => { if (active) setHistory(res.captions || []); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  return (
    <motion.div
      initial={{ opacity: 0, x: 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 32 }}
      className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#0c0523]/95 backdrop-blur-2xl border-l border-white/10 flex flex-col shadow-2xl"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-purple-400" />
          <span className="text-sm font-extrabold text-white">Caption History</span>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg text-gray-500 hover:text-white transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04]">
        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
          </div>
        )}
        {failed && <p role="alert" className="p-5 text-sm text-red-300">Could not load caption history.</p>}
        {!loading && !failed && history.length === 0 && (
          <div className="py-16 text-center text-gray-500 text-sm">No history yet</div>
        )}
        {history.map(item => (
          <button
            key={item.id}
            onClick={() => { onRestore(item); onClose(); }}
            className="w-full text-left px-5 py-4 hover:bg-white/[0.03] transition-colors"
          >
            <p className="text-xs font-semibold text-gray-200 line-clamp-2 mb-1">{item.raw_update}</p>
            <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
              <Clock className="w-3 h-3" />
              {new Date(item.created_at).toLocaleString()}
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

interface SocialCaptionGeneratorProps {
  token: string;
}

export default function SocialCaptionGenerator({ token }: SocialCaptionGeneratorProps) {
  const [rawUpdate, setRawUpdate] = useState('');
  const [result, setResult] = useState<SocialCaptionResult | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const { toast, show: showToast } = useToast();

  const handleGenerate = async () => {
    if (rawUpdate.trim().length < 5) {
      setError('Enter an update between 5 and 1500 characters.');
      return;
    }
    setGenerating(true);
    setError('');
    setResult(null);
    setSaved(false);
    try {
      const res = await socialCaptionApi.generate(token, rawUpdate.trim());
      setResult(res);
      // Auto-save to backend
      setSaving(true);
      try {
        await socialCaptionApi.save(token, rawUpdate.trim(), res);
        setSaved(true);
      } catch {
        // Save failure is non-fatal — user still gets captions
        showToast('Generated! (save to history failed)');
      } finally {
        setSaving(false);
      }
    } catch (error) {
      setError(error instanceof CaptionGenerationError ? error.message : 'Internal server error. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleRestore = (c: SocialCaption) => {
    setRawUpdate(c.raw_update);
    setResult({ instagram: c.instagram, linkedin: c.linkedin, facebook: c.facebook, whatsapp: c.whatsapp });
    setSaved(true);
  };

  const charCount = rawUpdate.length;

  return (
    <div className="space-y-6 relative">

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            key={toast.key}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold backdrop-blur-xl shadow-xl"
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header row */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-purple-900/30">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">Social Caption Generator</h2>
            <p className="text-[10px] text-gray-500 font-medium">AI-powered · Instagram · LinkedIn · Facebook · WhatsApp</p>
          </div>
        </div>
        <button
          onClick={() => setShowHistory(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.04] text-gray-400 hover:text-white text-xs font-semibold transition-all"
        >
          <History className="w-3.5 h-3.5" />
          History
        </button>
      </div>

      {/* Input area */}
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] overflow-hidden">
        <div className="px-4 pt-3 pb-1 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Raw Content Update</span>
          <span className={`text-[10px] font-mono font-bold ${charCount > 1200 ? 'text-amber-400' : 'text-gray-600'}`}>
            {charCount} / 1500
          </span>
        </div>
        <textarea
          value={rawUpdate}
          onChange={e => setRawUpdate(e.target.value.slice(0, 1500))}
          placeholder={`Describe what you want to post...\n\nE.g. "We just completed a brand identity kit for a Dubai-based fashion startup — logo, colours, typography and brand guidelines PDF all delivered."`}
          maxLength={1500}
          rows={6}
          className="w-full bg-transparent px-4 pb-4 text-sm text-gray-200 placeholder:text-gray-600 resize-none focus:outline-none leading-relaxed"
        />
        <div className="px-4 pb-4 flex items-center justify-between gap-3 border-t border-white/[0.05] pt-3">
          <p className="text-[11px] text-gray-600 leading-snug max-w-md">
            Paste the raw update above — the AI will write platform-specific captions following your agency's brand voice.
          </p>
          <button
            id="social-caption-generate-btn"
            onClick={handleGenerate}
            disabled={generating || !rawUpdate.trim()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-purple-900/40 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shrink-0"
          >
            {generating ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating…</>
            ) : (
              <><Sparkles className="w-3.5 h-3.5" /> Generate</>
            )}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-3 px-4 py-3.5 rounded-xl border border-red-500/20 bg-red-500/[0.07]"
        >
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-300 font-medium leading-relaxed">{error}</p>
        </motion.div>
      )}

      {/* Save status */}
      {saving && (
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Loader2 className="w-3 h-3 animate-spin" />
          Saving to history…
        </div>
      )}
      {saved && !saving && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-2 text-xs text-emerald-400"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          Saved to history
        </motion.div>
      )}

      {/* Platform cards */}
      {result && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-500">
            <Sparkles className="w-3 h-3 text-purple-400" />
            Generated Captions — click hashtag pills to copy individually
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {PLATFORMS.map((p, i) => (
              <PlatformCard
                key={p.key}
                platform={p}
                data={result[p.key]}
                index={i}
              />
            ))}
          </div>
        </div>
      )}

      {/* History panel */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowHistory(false)}
            />
            <HistoryPanel
              token={token}
              onRestore={handleRestore}
              onClose={() => setShowHistory(false)}
            />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
