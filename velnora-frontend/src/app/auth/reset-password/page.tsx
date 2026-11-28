'use client';

import { useState, useEffect, Suspense } from 'react';
import { motion } from 'framer-motion';
import { Lock, ArrowRight, AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import AppBackground from '@/components/AppBackground';
import ThemeToggle from '@/components/ThemeToggle';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') || '';
  const isRequired = searchParams.get('required') === 'true';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError('Invalid or missing password reset token. Please request a new reset link.');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter your new password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await authApi.resetPassword(token, newPassword);
      setSuccess(true);
      setTimeout(() => {
        router.push('/login');
      }, 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reset your password. Please request a new link.');
    } finally {
      setLoading(false);
    }
  };

  return (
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
        <h2 className="auth-heading text-2xl font-black tracking-tight">
          {isRequired ? 'Mandatory Password Setup' : 'Set New Password'}
        </h2>
        <p className="auth-subtext text-xs font-medium mt-1">
          {isRequired 
            ? 'For security, please set your permanent password before accessing your VELNORA portal'
            : 'Choose a strong password for your VELNORA portal account'}
        </p>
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

      {success ? (
        <div className="text-center py-4">
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto mb-4 text-emerald-500 dark:text-emerald-400">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold auth-heading mb-2">Password Reset Successful!</h3>
          <p className="auth-subtext text-xs leading-relaxed mb-6">
            Your password has been updated. Redirecting you to the login page now...
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-purple-500/30"
          >
            Go to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="auth-input-label block text-xs font-black uppercase tracking-wider mb-1.5">New Password *</label>
            <div className="relative">
              <input
                required
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Min. 8 characters"
                className="auth-input w-full rounded-xl pl-11 pr-11 py-3 text-sm font-semibold outline-none transition-all shadow-sm"
              />
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-600 dark:text-purple-400" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-600 dark:hover:text-white transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="auth-input-label block text-xs font-black uppercase tracking-wider mb-1.5">Confirm New Password *</label>
            <div className="relative">
              <input
                required
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="auth-input w-full rounded-xl pl-11 pr-4 py-3 text-sm font-semibold outline-none transition-all shadow-sm"
              />
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-600 dark:text-purple-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !token}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 hover:from-purple-500 hover:to-pink-600 text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-500/35 hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 border border-purple-400/30 mt-3 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>Update Password <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </form>
      )}
    </motion.div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="auth-main min-h-screen font-sans flex items-center justify-center p-4 sm:p-6 lg:p-12 relative overflow-hidden transition-colors duration-300">
      <AppBackground />
      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle />
      </div>
      <div className="auth-form-panel w-full relative z-10 py-12">
        <Suspense fallback={<div className="text-center text-white">Loading...</div>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}
