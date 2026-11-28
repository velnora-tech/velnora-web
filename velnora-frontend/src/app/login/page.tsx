'use client';

import { useState, useEffect } from 'react';
import { isAuthError } from '@supabase/supabase-js';
import { Activity, AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, FolderOpen, KeyRound, Lock, Mail, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { workspaceForRole } from '@/lib/workspace';
import ThemeToggle from '@/components/ThemeToggle';
import { supabase } from '@/lib/supabase';
import TurnstileWidget from '@/components/TurnstileWidget';
import VelnoraLogo from '@/components/VelnoraLogo';
import './login.css';

const GoogleIcon = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
  </svg>
);

const GithubIcon = () => (
  <svg className="w-5 h-5 shrink-0 fill-current" viewBox="0 0 24 24">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

const LinkedinIcon = () => (
  <svg className="w-5 h-5 shrink-0 fill-[#0A66C2]" viewBox="0 0 24 24">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
  </svg>
);

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | 'github' | 'linkedin' | null>(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAttempt, setCaptchaAttempt] = useState(0);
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captchaToken || loading || passkeyLoading || socialLoading !== null) return;
    setLoading(true);
    setError('');
    try {
      const res = await authApi.login({ email, password, turnstile_token: captchaToken });
      if (res.must_reset_password || res.user?.must_reset_password) {
        localStorage.setItem('velnora_token', res.token);
        if (res.user) localStorage.setItem('velnora_user', JSON.stringify(res.user));
        if (res.reset_token) {
          router.push(`/auth/reset-password?token=${encodeURIComponent(res.reset_token)}&required=true`);
        } else {
          router.push('/auth/reset-password?required=true');
        }
        return;
      }

      const user = res.user ?? await authApi.me(res.token);
      localStorage.setItem('velnora_token', res.token);
      localStorage.setItem('velnora_user', JSON.stringify(user));
      router.replace(workspaceForRole(user.role));
    } catch (err: any) {
      console.warn('[Auth]', err.message);
      setError(err.message || 'Invalid email or password. Please check your credentials and try again.');
      setCaptchaToken('');
      setCaptchaAttempt((attempt) => attempt + 1);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthLogin = async (providerKey: 'google' | 'github' | 'linkedin') => {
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
      setError(err.message || `${providerKey} sign in failed`);
      setSocialLoading(null);
    }
  };

  const handlePasskeyLogin = async () => {
    if (!captchaToken || loading || passkeyLoading || socialLoading) return;

    setPasskeyLoading(true);
    setError('');
    setCaptchaToken('');
    try {
      const { data, error: passkeyError } = await supabase.auth.signInWithPasskey({ options: { captchaToken } });
      if (passkeyError) throw passkeyError;
      if (!data?.session) throw new Error('Passkey sign-in did not return a session. Please try again.');

      const res = await authApi.oauthSync(data.session.access_token);
      if (!res.token) throw new Error('Could not open your workspace. Please try again.');
      localStorage.setItem('velnora_token', res.token);
      if (res.user) localStorage.setItem('velnora_user', JSON.stringify(res.user));
      router.replace(res.user ? workspaceForRole(res.user.role) : '/dashboard');
    } catch (err) {
      setCaptchaToken('');
      setCaptchaAttempt((attempt) => attempt + 1);
      let message = err instanceof Error ? err.message : 'Passkey sign-in failed. Please try again.';
      if (/timeout-or-duplicate/i.test(message)) {
        message = 'The security check expired or was already used. Wait for the new check to finish, then try again.';
      } else if ((isAuthError(err) && err.code === 'captcha_failed') || /captcha protection/i.test(message)) {
        message = 'The security check could not be verified. Wait for the new check to finish, then try again.';
      } else if (/relying party|RP ID|registrable domain|SecurityError/i.test(message)) {
        message = 'This passkey cannot be used on this web address. Open the address where you registered it, or sign in with your password.';
      } else if (/notallowederror|cancel|timed? out|not allowed/i.test(message)) {
        message = 'Passkey sign-in was cancelled or timed out. You can try again or sign in with your password.';
      }
      setError(message);
    } finally {
      setPasskeyLoading(false);
    }
  };

  return (
    <main className="portal-login">
      <section className="portal-login-story" aria-label="About the VELNORA portal">
        <Link href="/" aria-label="VELNORA home" className="portal-login-brand">
          <VelnoraLogo variant="lockup" size="md" interactive={false} />
        </Link>
        <div className="portal-login-story-copy">
          <p className="portal-login-kicker">VELNORA PORTAL</p>
          <h2>Your work.<br />One workspace.</h2>
          <p>Follow the work in progress, share feedback, and find your final files in one place.</p>
          <ul className="portal-login-features">
            <li><Activity size={18} aria-hidden="true" /> Track campaign progress</li>
            <li><MessageSquare size={18} aria-hidden="true" /> Review briefs and share feedback</li>
            <li><FolderOpen size={18} aria-hidden="true" /> Find campaign assets</li>
          </ul>
        </div>
      </section>

      <section className="portal-login-main" aria-labelledby="login-title">
        <div className="portal-login-top">
          <Link href="/" className="portal-login-back"><ArrowLeft size={16} aria-hidden="true" /> Back to home</Link>
          <ThemeToggle />
        </div>

        <div className="portal-login-form-wrap">
          <div className="portal-login-heading">
            <h1 id="login-title">Sign in to VELNORA</h1>
            <p>Access your client or agency workspace.</p>
          </div>

          {error && <div className="portal-login-error" role="alert"><AlertCircle size={18} aria-hidden="true" /><span>{error}</span></div>}

          <form method="post" onSubmit={handleLogin} className="portal-login-form">
            <label htmlFor="login-email">Email address</label>
            <div className="portal-login-input">
              <Mail size={17} aria-hidden="true" />
              <input id="login-email" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" />
            </div>

            <div className="portal-login-password-label">
              <label htmlFor="login-password">Password</label>
              <Link href="/auth/forgot-password">Forgot password?</Link>
            </div>
            <div className="portal-login-input">
              <Lock size={17} aria-hidden="true" />
              <input id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>

            <div className="portal-login-verification">
              <TurnstileWidget key={captchaAttempt} action="login" size="flexible" onVerify={setCaptchaToken} onExpire={() => setCaptchaToken('')} onError={() => setCaptchaToken('')} />
            </div>
            <button type="submit" className="portal-login-submit" disabled={!captchaToken || loading || passkeyLoading || socialLoading !== null}>
              {loading ? 'Signing in…' : captchaToken ? 'Sign in' : 'Waiting for verification…'} <ArrowRight size={17} aria-hidden="true" />
            </button>
          </form>

          <div className="portal-login-divider">Other sign-in options</div>
          <div className="portal-login-providers">
            {[
              { id: 'google', label: 'Google', icon: GoogleIcon },
              { id: 'github', label: 'GitHub', icon: GithubIcon },
              { id: 'linkedin', label: 'LinkedIn', icon: LinkedinIcon },
            ].map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => handleOAuthLogin(id as 'google' | 'github' | 'linkedin')} disabled={socialLoading !== null || loading || passkeyLoading} aria-label={'Sign in with ' + label}>
                <Icon /> {socialLoading === id ? 'Connecting…' : label}
              </button>
            ))}
          </div>
          <button type="button" className="portal-login-passkey" onClick={handlePasskeyLogin} disabled={!captchaToken || loading || passkeyLoading || socialLoading !== null}>
            <KeyRound size={17} aria-hidden="true" /> {passkeyLoading ? 'Waiting for passkey…' : 'Sign in with a passkey'}
          </button>

          <p className="portal-login-footer">Need a client account? <Link href="/signup">Create an account</Link></p>
        </div>
      </section>
    </main>
  );
}
