'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Rocket, Mail, Lock, User, ArrowRight, AlertCircle, ArrowLeft, 
  Sparkles, CheckCircle2, Eye, EyeOff, ShieldCheck, Star, TrendingUp, Zap
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import AppBackground from '@/components/AppBackground';
import ThemeToggle from '@/components/ThemeToggle';
import { supabase } from '@/lib/supabase';
import TurnstileWidget from '@/components/TurnstileWidget';
import VelnoraLogo from '@/components/VelnoraLogo';

const GoogleIcon = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
  </svg>
);

const GithubIcon = () => (
  <svg className="w-5 h-5 shrink-0 fill-current text-slate-800 dark:text-white" viewBox="0 0 24 24">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

const LinkedinIcon = () => (
  <svg className="w-5 h-5 shrink-0 fill-[#0A66C2]" viewBox="0 0 24 24">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
  </svg>
);

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | 'github' | 'linkedin' | null>(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  // Reset loading state if user navigates back to page or focuses window
  useEffect(() => {
    const handleReset = () => {
      setLoading(false);
      setSocialLoading(null);
    };
    window.addEventListener('pageshow', handleReset);
    window.addEventListener('focus', handleReset);
    return () => {
      window.removeEventListener('pageshow', handleReset);
      window.removeEventListener('focus', handleReset);
    };
  }, []);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    setLoading(true);
    setError('');

    try {
      await authApi.register({ name, email, password });
      router.replace('/login');
    } catch (err: any) {
      console.warn('[Signup]', err.message);
      setError(err.message || 'Signup failed. Please try a different email address.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthSignup = async (providerKey: 'google' | 'github' | 'linkedin') => {
    const provider = providerKey === 'linkedin' ? 'linkedin_oidc' : providerKey;
    try {
      setSocialLoading(providerKey);
      setError('');
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${origin}/auth/callback`,
        },
      });
      if (error) throw error;

      setTimeout(() => {
        setSocialLoading(null);
      }, 4000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || `${providerKey} sign up failed`);
      setSocialLoading(null);
    }
  };

  return (
    <main className="auth-main min-h-screen font-sans flex items-center justify-center p-4 sm:p-6 lg:p-8 relative transition-colors duration-300">
      {/* Ambient Background Orbs */}
      <AppBackground />

      {/* Top Navigation Controls */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20">
        <Link 
          href="/" 
          className="flex items-center gap-2 text-slate-700 dark:text-gray-200 hover:text-[#14B8A6] dark:hover:text-white bg-white/80 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/15 border border-[#DCEDE9] dark:border-white/15 rounded-xl px-3.5 py-2 text-xs font-bold transition-all backdrop-blur-md shadow-sm"
        >
          <ArrowLeft className="w-4 h-4 text-[#14B8A6]" />
          Back to Home
        </Link>
      </div>

      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <ThemeToggle />
      </div>

      {/* Split-Screen Container */}
      <div className="w-full auth-signup-card grid lg:grid-cols-12 rounded-[28px] lg:rounded-[32px] overflow-hidden auth-glass-card shadow-2xl relative z-10 my-6 sm:my-8">
        
        {/* Left Side: Registration Form */}
        <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-between relative">
          <div>
            
            {/* Logo & Header */}
            <div className="flex flex-col items-center mb-4 sm:mb-5 text-center">
              <Link href="/" className="group mb-2">
                <VelnoraLogo variant="lockup" size="lg" className="h-10 text-[#0A2A2F] dark:text-[#F7F9F8]" />
              </Link>
              <h2 className="auth-heading text-2xl font-black tracking-tight">Create Client Account</h2>
              <p className="auth-subtext text-xs font-medium mt-1">Get started with your agency growth portal today</p>
            </div>

            {/* Error Banner */}
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-start gap-3 shadow-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </motion.div>
            )}

            {/* Social OAuth Buttons Grid */}
            <div className="grid grid-cols-3 gap-2.5 mb-6">
              <button
                type="button"
                onClick={() => handleOAuthSignup('google')}
                disabled={socialLoading !== null}
                className="auth-google-btn py-3 px-2.5 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.02]"
                title="Sign up with Google"
              >
                {socialLoading === 'google' ? (
                  <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <GoogleIcon />
                    <span className="font-extrabold text-[11px]">Google</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleOAuthSignup('github')}
                disabled={socialLoading !== null}
                className="auth-google-btn py-3 px-2.5 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.02]"
                title="Sign up with GitHub"
              >
                {socialLoading === 'github' ? (
                  <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <GithubIcon />
                    <span className="font-extrabold text-[11px]">GitHub</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleOAuthSignup('linkedin')}
                disabled={socialLoading !== null}
                className="auth-google-btn py-3 px-2.5 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.02]"
                title="Sign up with LinkedIn"
              >
                {socialLoading === 'linkedin' ? (
                  <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <LinkedinIcon />
                    <span className="font-extrabold text-[11px]">LinkedIn</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative flex items-center justify-center mb-6">
              <div className="border-t border-slate-200 dark:border-white/10 w-full" />
              <span className="auth-or-badge uppercase tracking-wider text-[10px] font-black px-3 py-1 rounded-full absolute">
                Or sign up with email
              </span>
            </div>

            {/* Email / Password Form */}
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label className="auth-field-label block text-xs font-black uppercase tracking-wider mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="auth-input w-full rounded-2xl pl-11 pr-4 py-3.5 text-xs font-medium outline-none transition-all"
                  />
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-600 dark:text-purple-400" />
                </div>
              </div>

              <div>
                <label className="auth-field-label block text-xs font-black uppercase tracking-wider mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="auth-input w-full rounded-2xl pl-11 pr-4 py-3.5 text-xs font-medium outline-none transition-all"
                  />
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-600 dark:text-purple-400" />
                </div>
              </div>

              <div>
                <label className="auth-field-label block text-xs font-black uppercase tracking-wider mb-2">
                  Password (Min. 8 characters)
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="auth-input w-full rounded-2xl pl-11 pr-11 py-3.5 text-xs font-medium outline-none transition-all"
                  />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <TurnstileWidget action="signup" onVerify={(token) => setCaptchaToken(token)} />

              <button
                type="submit"
                disabled={loading}
                className="auth-submit-btn w-full py-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    Create Account &amp; Enter Portal
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Footer Link */}
          <div className="text-center mt-8 pt-6 border-t border-slate-200/60 dark:border-white/10">
            <p className="auth-subtext text-xs font-semibold">
              Already have a portal account?{' '}
              <Link href="/login" className="text-purple-600 dark:text-purple-400 font-extrabold hover:underline">
                Sign in here
              </Link>
            </p>
          </div>
        </div>

        {/* Right Side: High-Contrast Marketing Details Banner */}
        <div className="auth-split-right hidden lg:flex lg:col-span-5 p-7 flex-col justify-between relative overflow-hidden border-l border-purple-200 dark:border-white/15 shadow-inner bg-gradient-to-b from-purple-50/90 via-indigo-50/70 to-purple-50/90 dark:from-purple-950/90 dark:via-indigo-950/80 dark:to-purple-950/90">
          {/* Ambient Lighting & Animated Orbs */}
          <motion.div 
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-16 -right-16 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" 
          />
          <motion.div 
            animate={{ scale: [1.1, 1, 1.1], opacity: [0.4, 0.7, 0.4] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -bottom-10 -left-10 w-64 h-64 bg-pink-500/20 rounded-full blur-3xl pointer-events-none" 
          />

          {/* Top Header & Live Ticker */}
          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-between">
              <div className="badge-pill inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 dark:bg-purple-500/20 border border-purple-300 dark:border-purple-400/30 text-purple-800 dark:text-purple-200 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-amber-400 animate-spin" style={{ animationDuration: '6s' }} /> INSTANT ONBOARDING
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-400/30 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
                Live Portal
              </div>
            </div>

            <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-tight drop-shadow-sm font-display">
              Start Scaling Your Brand &amp; Campaigns Today
            </h3>

            <p className="text-xs text-slate-600 dark:text-purple-100/90 font-medium leading-relaxed">
              Create your client portal account to collaborate with dedicated growth architects, access custom proposal designs, and track campaign deliverables.
            </p>

            {/* Live Stats Bar */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="p-2.5 rounded-xl bg-white/90 dark:bg-white/10 border border-purple-200/80 dark:border-white/15 backdrop-blur-md text-center shadow-sm">
                <p className="text-sm font-black text-purple-700 dark:text-amber-300">100%</p>
                <p className="text-[9px] font-extrabold uppercase text-slate-600 dark:text-purple-200 tracking-wider">Transparency</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white/90 dark:bg-white/10 border border-purple-200/80 dark:border-white/15 backdrop-blur-md text-center shadow-sm">
                <p className="text-sm font-black text-emerald-600 dark:text-emerald-300">Fast</p>
                <p className="text-[9px] font-extrabold uppercase text-slate-600 dark:text-purple-200 tracking-wider">Setup</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white/90 dark:bg-white/10 border border-purple-200/80 dark:border-white/15 backdrop-blur-md text-center shadow-sm">
                <p className="text-sm font-black text-cyan-600 dark:text-cyan-300">Dedicated</p>
                <p className="text-[9px] font-extrabold uppercase text-slate-600 dark:text-purple-200 tracking-wider">Growth Team</p>
              </div>
            </div>
          </div>

          {/* Feature Highlights Grid */}
          <div className="relative z-10 space-y-2.5 my-3">
            <motion.div 
              whileHover={{ x: 4 }}
              className="p-3.5 rounded-2xl bg-white/90 dark:bg-white/10 border border-purple-200/80 dark:border-white/15 backdrop-blur-md flex items-center gap-3 transition-all cursor-pointer shadow-sm hover:border-purple-400"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 border border-purple-300/40 flex items-center justify-center text-amber-300 shrink-0 shadow-md">
                <Rocket className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">Instant Campaign Activation</p>
                <p className="text-[10px] text-slate-600 dark:text-purple-100/90 font-medium">Kick off creative briefs &amp; strategy proposals</p>
              </div>
            </motion.div>

            <motion.div 
              whileHover={{ x: 4 }}
              className="p-3.5 rounded-2xl bg-white/90 dark:bg-white/10 border border-purple-200/80 dark:border-white/15 backdrop-blur-md flex items-center gap-3 transition-all cursor-pointer shadow-sm hover:border-purple-400"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-600 to-purple-500 border border-pink-300/40 flex items-center justify-center text-pink-200 shrink-0 shadow-md">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">Direct Messaging Hub</p>
                <p className="text-[10px] text-slate-600 dark:text-purple-100/90 font-medium">Real-time status updates &amp; team collaboration</p>
              </div>
            </motion.div>

            <motion.div 
              whileHover={{ x: 4 }}
              className="p-3.5 rounded-2xl bg-white/90 dark:bg-white/10 border border-purple-200/80 dark:border-white/15 backdrop-blur-md flex items-center gap-3 transition-all cursor-pointer shadow-sm hover:border-purple-400"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 border border-cyan-300/40 flex items-center justify-center text-cyan-200 shrink-0 shadow-md">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">Biometric Passkey Sign-In</p>
                <p className="text-[10px] text-slate-600 dark:text-purple-100/90 font-medium">Passwordless 1-tap sign in with TouchID / FaceID</p>
              </div>
            </motion.div>
          </div>

          {/* Footer Security Badge */}
          <div className="relative z-10 pt-3 border-t border-purple-200 dark:border-white/15 flex items-center justify-between text-[11px] font-bold">
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
              Bank-Grade Security
            </span>
            <div className="flex items-center gap-1 text-amber-600 dark:text-amber-300 font-extrabold">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>4.9 / 5 Client Rating</span>
            </div>
          </div>
        </div>

      </div>
    </main>
  );
}
