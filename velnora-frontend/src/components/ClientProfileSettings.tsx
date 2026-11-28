'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  User, Mail, Building, Phone, Shield, Lock, CheckCircle2, 
  AlertCircle, Sparkles, Key, Save, UserCheck, Eye, EyeOff, Hash,
  Upload, Image as ImageIcon, Link as LinkIcon, Camera
} from 'lucide-react';
import { authApi, User as UserType } from '@/lib/api';
import { supabase } from '@/lib/supabase';

interface ClientProfileSettingsProps {
  user: UserType;
  token: string;
  onUserUpdated?: (updated: UserType) => void;
}

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
];

export default function ClientProfileSettings({ user, token, onUserUpdated }: ClientProfileSettingsProps) {
  const [name, setName] = useState(user.name || '');
  const [company, setCompany] = useState(user.company || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [showCustomUrlInput, setShowCustomUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Security Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [securityMsg, setSecurityMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setProfileMsg({ type: 'error', text: 'Image file size must be smaller than 10MB' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 400;
        const MAX_HEIGHT = 400;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setAvatar(compressedDataUrl);
          setProfileMsg({ type: 'success', text: 'Custom photo processed! Click "Save Profile Changes" below to apply.' });
        }
      };
      if (typeof event.target?.result === 'string') {
        img.src = event.target.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const updated = await authApi.updateProfile({ name, company, phone, avatar }, token);
      setProfileMsg({ type: 'success', text: 'Profile & custom photo updated successfully!' });
      if (onUserUpdated) onUserUpdated(updated);
    } catch (err: any) {
      console.error(err);
      setProfileMsg({ type: 'error', text: err.message || 'Failed to update profile' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSecuritySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setSecurityMsg({ type: 'error', text: 'New passwords do not match' });
      return;
    }
    if (newPassword.length < 8) {
      setSecurityMsg({ type: 'error', text: 'Password must be at least 8 characters long' });
      return;
    }

    setSavingSecurity(true);
    setSecurityMsg(null);
    try {
      await authApi.changePassword({ current_password: currentPassword, new_password: newPassword }, token);
      setSecurityMsg({ type: 'success', text: 'Password updated successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      console.error(err);
      setSecurityMsg({ type: 'error', text: err.message || 'Failed to change password' });
    } finally {
      setSavingSecurity(false);
    }
  };

  return (
    <div className="space-y-8">

      {/* Header Banner */}
      <div className="portal-profile-intro p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-purple-900/40 via-purple-800/30 to-pink-900/40 border border-purple-500/30 backdrop-blur-xl relative overflow-hidden shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div className="flex min-w-0 items-center gap-4">
            <div className="relative group shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-purple-600 via-pink-500 to-cyan-400 p-0.5 shadow-xl shadow-purple-500/30">
                <div className="w-full h-full rounded-[14px] bg-[#0d0726] flex items-center justify-center overflow-hidden relative">
                  {avatar ? (
                    <img src={avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                      {user.name ? user.name.slice(0, 2).toUpperCase() : 'VL'}
                    </span>
                  )}
                  {/* Quick Change Overlay */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                    title="Upload Custom Photo"
                  >
                    <Camera className="w-5 h-5 text-purple-300" />
                  </button>
                </div>
              </div>
            </div>
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <div className="flex flex-wrap items-center gap-2.5 mb-1">
                <h2 className="text-2xl sm:text-3xl font-black text-white">{user.name}</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-400/30">
                  {user.role} Portal
                </span>
              </div>
              <p className="text-xs text-gray-300 font-medium flex flex-wrap items-center gap-3">
                <span>{user.email}</span>
                {user.client_code && (
                  <span className="inline-flex items-center gap-1 font-bold text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/30">
                    <Hash className="w-3 h-3" /> Client Code: {user.client_code}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white/10 dark:bg-black/40 px-4 py-2 rounded-xl border border-white/15 text-xs text-gray-200">
            <UserCheck className="w-4 h-4 text-emerald-400" />
            <span>Account Verified & Active</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: General Profile Settings */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-7 min-w-0 space-y-6 h-full flex flex-col"
        >
          <div className="auth-glass-card p-6 sm:p-8 rounded-3xl backdrop-blur-xl h-full flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white">General Profile Details</h2>
                <p className="text-xs text-gray-400">Update your profile photo, account name, company, and contact</p>
              </div>
            </div>

            {profileMsg && (
              <div role={profileMsg.type === 'error' ? 'alert' : 'status'} className={`mb-6 p-4 rounded-2xl border text-xs font-bold flex items-center gap-3 ${
                profileMsg.type === 'success' 
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' 
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
              }`}>
                {profileMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />}
                <span>{profileMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-5">
              
              {/* Profile Avatar Selection & Custom Upload */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-black uppercase tracking-wider text-purple-300">Profile Photo / Avatar</label>
                  <button
                    type="button"
                    onClick={() => setShowCustomUrlInput(!showCustomUrlInput)}
                    className="text-[11px] font-bold text-purple-400 hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    {showCustomUrlInput ? 'Hide URL Input' : 'Paste Photo URL'}
                  </button>
                </div>

                {/* Upload Button + Presets Bar */}
                <div className="flex items-center gap-3 overflow-x-auto pb-2">
                  
                  {/* File Upload Button */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-12 h-12 rounded-xl border border-dashed border-purple-400/50 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 flex flex-col items-center justify-center text-[10px] font-bold transition-all shrink-0 cursor-pointer shadow-sm group"
                    title="Upload image from computer"
                  >
                    <Upload className="w-4 h-4 mb-0.5 group-hover:scale-110 transition-transform" />
                    Upload
                  </button>

                  {/* Initials Fallback */}
                  <button
                    type="button"
                    onClick={() => setAvatar('')}
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center text-xs font-bold transition-all shrink-0 cursor-pointer ${
                      !avatar ? 'border-purple-400 bg-purple-600/30 text-white ring-2 ring-purple-500/50' : 'border-white/15 bg-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    Initials
                  </button>

                  {/* Preset Avatars */}
                  {AVATAR_PRESETS.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAvatar(url)}
                      className={`w-12 h-12 rounded-xl overflow-hidden border transition-all shrink-0 cursor-pointer ${
                        avatar === url ? 'border-purple-400 ring-2 ring-purple-500/50 scale-105' : 'border-white/15 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>

                {/* Custom Photo URL Input */}
                {showCustomUrlInput && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
                    <input
                      type="url"
                      value={avatar.startsWith('data:') ? '' : avatar}
                      onChange={e => setAvatar(e.target.value)}
                      placeholder="Paste image URL (https://example.com/my-photo.jpg)"
                      className="auth-input w-full rounded-xl px-4 py-2.5 text-xs outline-none"
                    />
                  </motion.div>
                )}
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-purple-300 mb-2">Full Name</label>
                <div className="relative">
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="John Doe"
                    className="auth-input w-full rounded-xl pl-11 pr-4 py-3 text-sm font-semibold outline-none transition-all"
                  />
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-purple-300 mb-2">Company / Organization</label>
                <div className="relative">
                  <input
                    type="text"
                    value={company}
                    onChange={e => setCompany(e.target.value)}
                    placeholder="Acme Growth Inc."
                    className="auth-input w-full rounded-xl pl-11 pr-4 py-3 text-sm font-semibold outline-none transition-all"
                  />
                  <Building className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-purple-300 mb-2">Phone Number</label>
                <div className="relative">
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="auth-input w-full rounded-xl pl-11 pr-4 py-3 text-sm font-semibold outline-none transition-all"
                  />
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-purple-300 mb-2">Email Address (Primary)</label>
                <div className="relative">
                  <input
                    disabled
                    type="email"
                    value={user.email}
                    className="w-full bg-white/5 border border-white/10 text-gray-400 rounded-xl pl-11 pr-4 py-3 text-sm font-semibold outline-none cursor-not-allowed"
                  />
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                </div>
                <p className="text-[11px] text-gray-400 mt-1">To change your primary email address, please contact support.</p>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="py-3.5 px-6 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-500/25 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {savingProfile ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <><Save className="w-4 h-4" /> Save Profile Changes</>
                )}
              </button>
            </form>
          </div>
        </motion.div>

        {/* Right Column: Security & Credentials */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-5 min-w-0 space-y-6 h-full flex flex-col"
        >
          <div className="auth-glass-card p-6 sm:p-8 rounded-3xl backdrop-blur-xl h-full flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-pink-500/20 border border-pink-400/30 flex items-center justify-center text-pink-300">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white">Security & Credentials</h2>
                <p className="text-xs text-gray-400">Manage account password and security settings</p>
              </div>
            </div>

            {securityMsg && (
              <div role={securityMsg.type === 'error' ? 'alert' : 'status'} className={`mb-6 p-4 rounded-2xl border text-xs font-bold flex items-center gap-3 ${
                securityMsg.type === 'success' 
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' 
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
              }`}>
                {securityMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />}
                <span>{securityMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleSecuritySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-purple-300 mb-1.5">Current Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="auth-input w-full rounded-xl pl-11 pr-11 py-3 text-sm font-semibold outline-none transition-all"
                  />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-purple-300 mb-1.5">New Password *</label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="auth-input w-full rounded-xl pl-11 pr-4 py-3 text-sm font-semibold outline-none transition-all"
                  />
                  <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-purple-300 mb-1.5">Confirm New Password *</label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="auth-input w-full rounded-xl pl-11 pr-4 py-3 text-sm font-semibold outline-none transition-all"
                  />
                  <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSecurity}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-pink-500/25 flex items-center justify-center gap-2 cursor-pointer border border-pink-400/30 mt-2 disabled:opacity-50"
              >
                {savingSecurity ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <><Lock className="w-4 h-4" /> Update Password</>
                )}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-white/10">
              <label className="block text-xs font-black uppercase tracking-wider text-purple-300 mb-2">
                Biometric &amp; Passkey Auth
              </label>
              <button
                type="button"
                onClick={async () => {
                  try {
                    setSavingSecurity(true);
                    setSecurityMsg(null);
                    const authAny = supabase.auth as any;
                    let res: any;

                    if (authAny.passkey?.startRegistration) {
                      const startRes = await authAny.passkey.startRegistration();
                      if (startRes?.error) throw startRes.error;
                      if (startRes?.data) {
                        const challengeId = startRes.data.challenge_id || startRes.data.challengeId || startRes.data.id;
                        const pkOptions = startRes.data.options?.publicKey || startRes.data.options;
                        
                        // Convert Base64 string challenge & user.id to Uint8Array ArrayBuffer
                        if (typeof pkOptions.challenge === 'string') {
                          const base64 = pkOptions.challenge.replace(/-/g, '+').replace(/_/g, '/');
                          pkOptions.challenge = Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer;
                        }
                        if (pkOptions.user && typeof pkOptions.user.id === 'string') {
                          const base64 = pkOptions.user.id.replace(/-/g, '+').replace(/_/g, '/');
                          pkOptions.user.id = Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer;
                        }

                        const credential = await navigator.credentials.create({ publicKey: pkOptions });
                        res = await authAny.passkey.verifyRegistration({ challengeId, challenge_id: challengeId, credential });
                      }
                    } else if (authAny.mfa?.webauthn?.register) {
                      res = await authAny.mfa.webauthn.register({ friendlyName: `${user.name || user.email || 'Client'}'s Device` });
                    } else {
                      throw new Error('Passkey WebAuthn is not supported in this browser SDK');
                    }

                    if (res?.error) throw res.error;
                    setSecurityMsg({ type: 'success', text: 'Passkey / Biometric Auth registered successfully!' });
                  } catch (err: any) {
                    let msg = err?.message || 'Passkey registration failed.';
                    if (msg.includes('relying party') || msg.includes('RP ID') || msg.includes('registrable domain') || msg.includes('SecurityError')) {
                      msg = 'Biometric Passkey registration is configured for live production (velnora.studio).';
                    } else if (msg.includes('NotAllowedError') || msg.includes('cancelled') || msg.includes('cancel')) {
                      msg = 'Biometric registration was cancelled or timed out.';
                    }
                    setSecurityMsg({ type: 'error', text: msg });
                  } finally {
                    setSavingSecurity(false);
                  }
                }}
                disabled={savingSecurity}
                className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-purple-400/30 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                <Key className="w-4 h-4 text-cyan-400" />
                Register TouchID / FaceID Passkey
              </button>
            </div>
          </div>

          {/* Account Overview Box */}
          <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl">
            <h3 className="text-xs font-black uppercase tracking-wider text-gray-300 mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" /> Portal Security Status
            </h3>
            <ul className="space-y-2 text-xs text-gray-300 font-medium">
              <li className="flex items-center justify-between py-1 border-b border-white/5">
                <span>Account Role</span>
                <span className="font-bold text-purple-300 uppercase">{user.role}</span>
              </li>
              <li className="flex items-center justify-between py-1 border-b border-white/5">
                <span>Client Code</span>
                <span className="font-mono font-bold text-cyan-300">{user.client_code || 'VLN-00042'}</span>
              </li>
              <li className="flex items-center justify-between py-1">
                <span>Created Date</span>
                <span className="text-gray-400">{user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}</span>
              </li>
            </ul>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
