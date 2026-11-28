'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { X, Sparkles, Loader2, Calendar, DollarSign, FileText } from 'lucide-react';
import { useLenis } from 'lenis/react';
import ServicePrice from '@/components/ServicePrice';
import type { PricingItem } from '@/lib/api';

interface ApplyServiceModalProps {
  product: PricingItem;
  token: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ApplyServiceModal({ product, token, onClose, onSuccess }: ApplyServiceModalProps) {
  const [newBudget, setNewBudget] = useState('');
  const [newReqs, setNewReqs] = useState('');
  const [newDeliveryDate, setNewDeliveryDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    lenis.stop();
    return () => { lenis.start(); };
  }, [lenis]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBudget || !newReqs || !newDeliveryDate) {
      setError('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const bodyPayload = {
        name: product.name,
        budget: newBudget,
        requirements: newReqs,
        delivery_date: new Date(newDeliveryDate).toISOString()
      };

      const res = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bodyPayload)
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to submit service brief');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to submit brief.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] overflow-y-auto dark-modal-override"
      style={{ backgroundColor: 'rgba(5, 0, 15, 0.85)', backdropFilter: 'blur(10px)' }}
      onWheel={e => e.stopPropagation()}
      onTouchMove={e => e.stopPropagation()}
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div className="flex min-h-full items-center justify-center p-4 sm:p-6 py-12">
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: -16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: -16 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="relative z-10 flex max-h-[calc(100vh-3rem)] w-full max-w-lg flex-col rounded-3xl border border-purple-500/20 bg-[#0e0725] text-white shadow-2xl my-auto dark-modal-override"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between px-7 pt-7 pb-4 border-b border-white/6 shrink-0">
            <div>
              <span className="text-[10px] font-bold tracking-widest text-cyan-400 uppercase block mb-0.5">
                Phase 1: Requirements Intake
              </span>
              <h3 className="text-xl font-black flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                {product.name}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full border border-white/10 hover:border-white/25 hover:bg-white/8 text-gray-400 hover:text-white transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-7 py-5 space-y-4 text-sm text-gray-300">
            <ServicePrice item={product} />
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl">
                {error}
              </div>
            )}

            <form id="apply-service-form" onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-purple-400" />
                  Monthly Budget Target *
                </label>
                <select
                  required
                  value={newBudget}
                  onChange={e => setNewBudget(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-xs text-white outline-none"
                >
                  <option value="" className="bg-[#0e0725]">Select budget range…</option>
                  <option value="<$1,000" className="bg-[#0e0725]">&lt; $1,000 / mo</option>
                  <option value="$1,000–$3,000" className="bg-[#0e0725]">$1,000–$3,000 / mo</option>
                  <option value="$3,000–$10,000" className="bg-[#0e0725]">$3,000–$10,000 / mo</option>
                  <option value="$10,000+" className="bg-[#0e0725]">$10,000+ / mo</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-purple-400" />
                  Target Delivery Date *
                </label>
                <input
                  required
                  type="date"
                  value={newDeliveryDate}
                  onChange={e => setNewDeliveryDate(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-purple-400" />
                  Campaign Guidelines &amp; Requirements *
                </label>
                <textarea
                  required
                  value={newReqs}
                  onChange={e => setNewReqs(e.target.value)}
                  rows={4}
                  placeholder="Outline key deliverables, brand guidelines, target audience, references..."
                  className="w-full bg-black/40 border border-white/10 focus:border-purple-500 rounded-xl px-4 py-2.5 text-xs text-white outline-none resize-none"
                />
              </div>
            </form>
          </div>

          {/* Footer */}
          <div className="shrink-0 px-7 py-5 border-t border-white/6">
            <button
              type="submit"
              form="apply-service-form"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 font-bold text-xs flex items-center justify-center gap-1.5 text-white disabled:opacity-50 transition-all hover:shadow-lg"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Submitting Requirements...
                </>
              ) : (
                'Submit Requirements & Enter Review Phase'
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </div>,
    document.body
  );
}
