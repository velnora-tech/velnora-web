'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, ArrowRight, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { authApi } from '@/lib/api';
import AppBackground from '@/components/AppBackground';
import ThemeToggle from '@/components/ThemeToggle';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await authApi.forgotPassword(email);
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to request a password reset. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-main min-h-screen font-sans flex items-center justify-center p-4 sm:p-6 lg:p-12 relative overflow-hidden transition-colors duration-300">
      <AppBackground />

      {/* Top Navigation Controls */}
      <div className="absolute top-6 left-6 z-20">
        <Link 
          href="/login" 
          className="flex items-center gap-2 text-slate-700 dark:text-gray-200 hover:text-[#7c3aed] dark:hover:text-white bg-white/80 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/15 border border-slate-200/90 dark:border-white/15 rounded-xl px-4 py-2.5 text-xs font-bold transition-all backdrop-blur-md shadow-sm"
        >
          <ArrowLeft className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          Back to Login
        </Link>
      </div>

      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle />
      </div>

      <div className="auth-form-panel w-full relative z-10 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="auth-glass-card p-8 sm:p-10 rounded-3xl backdrop-blur-2xl"
        >
          {/* Logo & Header */}
          <div className="flex flex-col items-center mb-8 text-center">
            <Link href="/" className="flex items-center gap-2.5 group mb-3">
              <img 
                src="/logo.png" 
                alt="VELNORA Logo"
                className="w-11 h-11 rounded-2xl object-cover border border-[#14B8A6]/60 shadow-lg shadow-[#14B8A6]/20 group-hover:scale-105 transition-transform"
              />
              <span className="text-3xl font-black tracking-tight text-[#0A2A2F] dark:text-[#F7F9F8]">
                VELNORA
              </span>
            </Link>
            <h2 className="auth-heading text-2xl font-black tracking-tight">Forgot Password</h2>
            <p className="auth-subtext text-xs font-medium mt-1">Enter your registered email and we&apos;ll send you a password reset link</p>
          </div>

          {error && (
            <motion.div role="alert"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-start gap-3 shadow-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </motion.div>
          )}

          {submitted ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto mb-4 text-emerald-500 dark:text-emerald-400">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold auth-heading mb-2">Check Your Email Inbox</h3>
              <p className="auth-subtext text-xs leading-relaxed mb-6">
                If an account exists for <strong className="text-purple-600 dark:text-purple-300">{email}</strong>, we have sent a password reset link. Please check your inbox and spam folder.
              </p>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-purple-500/30 hover:scale-[1.02] transition-all"
              >
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="auth-input-label block text-xs font-black uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="auth-input w-full rounded-xl pl-11 pr-4 py-3 text-sm font-semibold outline-none transition-all shadow-sm"
                  />
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-600 dark:text-purple-400" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 hover:from-purple-500 hover:to-pink-600 text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-500/35 hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 border border-purple-400/30 mt-3 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>Send Password Reset Link <ArrowRight className="w-4 h-4" /></>
                )}
              </button>
            </form>
          )}

          <p className="auth-subtext text-center text-xs font-medium mt-6">
            Remembered your password?{' '}
            <Link href="/login" className="text-purple-600 dark:text-purple-300 hover:underline font-black transition-colors">
              Log in here
            </Link>
          </p>
        </motion.div>
      </div>
    </main>
  );
}
