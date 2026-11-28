'use client';
import { useEffect, useState } from 'react';
import { Clock, Loader2, FileText, CheckCircle2, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { assetApi, Asset } from '@/lib/api';

interface RecentUploadsTimelineProps {
  token: string;
  refreshTrigger?: number;
}

export default function RecentUploadsTimeline({ token, refreshTrigger }: RecentUploadsTimelineProps) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);

  const loadTimeline = async () => {
    setLoading(true);
    try {
      // Get the latest 8 assets sorted by creation time
      const res = await assetApi.list(token, { limit: 8, sort_by: 'created_at', sort_order: 'desc' });
      setAssets(res.assets || []);
    } catch (err) {
      console.error('Failed to load recent activity timeline:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimeline();
  }, [refreshTrigger]);

  const getRelativeDateString = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} Days Ago`;
    return 'Last Week';
  };

  const getActionText = (asset: Asset) => {
    if (asset.status === 'approved') return 'Approved';
    if (asset.status === 'rejected') return 'Revision Required';
    return 'Delivered';
  };

  return (
    <div className="w-full bg-[#0e0725]/60 border border-white/10 rounded-3xl p-5 md:p-6 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2 mb-6 pb-3 border-b border-white/5">
        <Clock className="w-4 h-4 text-purple-400" />
        <h3 className="text-sm font-extrabold text-white tracking-wider uppercase">Recent Activity</h3>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-5 h-5 text-purple-500 animate-spin" />
        </div>
      ) : (assets || []).length === 0 ? (
        <div className="text-center py-8">
          <p className="text-xs text-gray-500">No recent deliverable activity recorded.</p>
        </div>
      ) : (
        <div className="relative border-l border-white/10 pl-4 ml-2 space-y-6">
          {(assets || []).map((asset) => {
            const relDate = getRelativeDateString(asset.created_at);
            const status = asset.status;
            return (
              <div key={asset.id} className="relative group">
                {/* Timeline Bullet */}
                <div className={`absolute left-[-21px] top-1 w-2.5 h-2.5 rounded-full border border-black transition-all ${
                  status === 'approved' ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' :
                  status === 'rejected' ? 'bg-red-400 shadow-[0_0_8px_#f87171]' :
                  'bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
                }`} />

                {/* Date Label */}
                <span className="block text-[9px] uppercase tracking-wider font-extrabold text-gray-500 mb-1">
                  {relDate}
                </span>

                {/* Event Message */}
                <div className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all">
                  <span className="text-xs font-semibold text-white block truncate mb-0.5">
                    {asset.title}
                  </span>
                  <div className="flex items-center justify-between text-[10px] text-gray-400 font-bold">
                    <span>{asset.category}</span>
                    <span className={`flex items-center gap-0.5 font-bold ${
                      status === 'approved' ? 'text-emerald-400' :
                      status === 'rejected' ? 'text-red-400' :
                      'text-cyan-400'
                    }`}>
                      {getActionText(asset)} <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
