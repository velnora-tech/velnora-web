'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { authApi } from '@/lib/api';
import { workspaceForRole } from '@/lib/workspace';
import AppBackground from '@/components/AppBackground';
import ThemeToggle from '@/components/ThemeToggle';
import { Rocket, ShieldCheck, CheckCircle2, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [providerName, setProviderName] = useState<string>('Social Account');
  const [step, setStep] = useState<number>(1);
  const syncedRef = useRef(false);

  useEffect(() => {
    const syncUser = async (session: any) => {
      if (!session?.user || syncedRef.current) return;
      syncedRef.current = true;

      try {
        setStep(1); // Identity Verified
        const supabaseUser = session.user;
        const email = supabaseUser.email;

        const rawProvider = 
          supabaseUser.app_metadata?.provider || 
          supabaseUser.identities?.[0]?.provider || 
          'social';

        const formattedProvider = 
          rawProvider === 'linkedin_oidc' ? 'LinkedIn' :
          rawProvider.charAt(0).toUpperCase() + rawProvider.slice(1);

        setProviderName(formattedProvider);

        if (!email) {
          throw new Error(`No email returned from ${formattedProvider} provider`);
        }

        setStep(2); // Provisioning Workspace
        // Sync user data with Go backend database
        const res = await authApi.oauthSync(session.access_token);

        // Store Go backend JWT token
        if (!res.token) throw new Error('Could not open your workspace. Please try again.');
        localStorage.setItem('velnora_token', res.token);
        if (res.user) localStorage.setItem('velnora_user', JSON.stringify(res.user));

        setStep(3); // Launching Dashboard
        router.replace(res.user ? workspaceForRole(res.user.role) : '/dashboard');
      } catch (err: any) {
        console.error('OAuth Callback Sync Error:', err);
        setError(err.message || 'Authentication sync failed. Please try logging in again.');
      }
    };

    // 1. Listen for Supabase auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        syncUser(session);
      }
    });

    // 2. Immediate & Delayed Session Check (fallback)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        syncUser(session);
      }
    });

    const timer = setTimeout(() => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          syncUser(session);
        } else if (!syncedRef.current) {
          setError('Could not retrieve social session. Please try logging in again.');
        }
      });
    }, 2500);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, [router]);

  return (
    <main className="auth-main min-h-screen font-sans flex items-center justify-center p-4 sm:p-6 relative overflow-hidden transition-colors duration-300">
      <AppBackground />

      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full auth-form-panel p-8 sm:p-10 rounded-[32px] auth-glass-card shadow-2xl text-center my-8 border border-purple-500/20">
        {error ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="space-y-6"
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-lg">
              <AlertCircle className="w-7 h-7" />
            </div>

            <div>
              <h2 className="text-2xl font-black tracking-tight text-rose-600 dark:text-rose-300">
                Sign In Failed
              </h2>
              <p className="text-xs font-semibold text-slate-600 dark:text-gray-300 mt-2 leading-relaxed">
                {error}
              </p>
            </div>

            <a 
              href="/login" 
              className="auth-submit-btn w-full py-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-2"
            >
              Return to Sign In
              <ArrowRight className="w-4 h-4" />
            </a>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {/* Animated Logo + Provider Glow */}
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute -inset-3 rounded-full bg-gradient-to-r from-[#0F4F4B] to-[#14B8A6] blur-xl opacity-60 animate-pulse" />
              <div className="relative w-20 h-20 rounded-2xl bg-white dark:bg-[#0A2A2F] border-2 border-[#14B8A6]/40 p-2 flex items-center justify-center shadow-2xl">
                <img 
                  src="/logo.png" 
                  alt="VELNORA Logo"
                  className="w-full h-full rounded-xl object-cover"
                />
              </div>
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#14B8A6]/15 border border-[#14B8A6]/30 text-[#0F4F4B] dark:text-[#14B8A6] text-[11px] font-black uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" /> Authenticating via {providerName}
              </div>
              <h2 className="auth-heading text-2xl font-black tracking-tight">
                Entering Client Portal
              </h2>
              <p className="auth-subtext text-xs font-medium mt-1">
                Synchronizing your account credentials with VELNORA Engine...
              </p>
            </div>

            {/* Step Progress Visualizer */}
            <div className="space-y-3 pt-2 text-left">
              <div className={`p-3 rounded-xl flex items-center gap-3 transition-all ${step >= 1 ? 'bg-purple-500/15 border border-purple-500/30 text-purple-900 dark:text-purple-200' : 'opacity-40'}`}>
                <CheckCircle2 className={`w-4 h-4 ${step >= 1 ? 'text-emerald-500 dark:text-emerald-400' : 'text-gray-400'}`} />
                <span className="text-xs font-bold">1. Verified {providerName} OAuth Identity</span>
              </div>

              <div className={`p-3 rounded-xl flex items-center gap-3 transition-all ${step >= 2 ? 'bg-purple-500/15 border border-purple-500/30 text-purple-900 dark:text-purple-200' : 'opacity-40'}`}>
                {step === 2 ? (
                  <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <CheckCircle2 className={`w-4 h-4 ${step > 2 ? 'text-emerald-500 dark:text-emerald-400' : 'text-gray-400'}`} />
                )}
                <span className="text-xs font-bold">2. Provisioning Secure Client Session</span>
              </div>

              <div className={`p-3 rounded-xl flex items-center gap-3 transition-all ${step >= 3 ? 'bg-purple-500/15 border border-purple-500/30 text-purple-900 dark:text-purple-200' : 'opacity-40'}`}>
                {step === 3 ? (
                  <Rocket className="w-4 h-4 text-purple-600 dark:text-purple-400 animate-bounce" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-gray-400" />
                )}
                <span className="text-xs font-bold">3. Launching Growth Dashboard</span>
              </div>
            </div>

            {/* Bottom Progress Line */}
            <div className="w-full h-1.5 bg-purple-500/15 rounded-full overflow-hidden relative shadow-inner">
              <motion.div
                className="h-full bg-gradient-to-r from-purple-600 via-pink-500 to-cyan-400 rounded-full"
                initial={{ width: '20%' }}
                animate={{ width: step === 1 ? '35%' : step === 2 ? '70%' : '100%' }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
