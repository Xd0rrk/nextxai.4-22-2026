'use client';

import { useState, useEffect } from 'react';
import { User, Bell, Shield, Paintbrush, Loader2, Sparkles, Check } from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authFetch } from '@/lib/auth-fetch';

export default function SettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('profile');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // States
  const [profileForm, setProfileForm] = useState({ display_name: '', bio: '', language: 'en', timezone: 'UTC' });
  const [prefsForm, setPrefsForm] = useState({ theme: 'dark', default_resolution: '1024x1024', default_style: 'studio-pro', compact_gallery_view: false, show_generation_tips: true });
  const [notifsForm, setNotifsForm] = useState({ generation_complete_email: true, product_updates: true, security_alerts: true });

  const { data: settings, isLoading } = useQuery({
    queryKey: ['user', 'settings'],
    queryFn: async () => {
      const res = await authFetch('/api/user/settings');
      if (!res.ok) throw new Error('Failed to fetch settings');
      return res.json();
    }
  });

  useEffect(() => {
    if (settings) {
      if (settings.profile) {
        setProfileForm({
          display_name: settings.profile.display_name || '',
          bio: settings.profile.bio || '',
          language: settings.profile.language || 'en',
          timezone: settings.profile.timezone || 'UTC'
        });
      }
      if (settings.prefs) {
        setPrefsForm({
          theme: settings.prefs.theme || 'dark',
          default_resolution: settings.prefs.default_resolution || '1024x1024',
          default_style: settings.prefs.default_style || 'studio-pro',
          compact_gallery_view: !!settings.prefs.compact_gallery_view,
          show_generation_tips: !!settings.prefs.show_generation_tips
        });
      }
      if (settings.notifs) {
        setNotifsForm({
          generation_complete_email: !!settings.notifs.generation_complete_email,
          product_updates: !!settings.notifs.product_updates,
          security_alerts: !!settings.notifs.security_alerts
        });
      }
    }
  }, [settings]);

  const mutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await authFetch('/api/user/settings', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to update settings');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'settings'] });
      setSuccessMsg('Settings updated successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  });

  const handleSaveProfile = () => mutation.mutate({ profile: profileForm });
  const handleSavePrefs = () => mutation.mutate({ prefs: prefsForm });
  const handleSaveNotifs = () => mutation.mutate({ notifs: notifsForm });

  const tabs = [
    { id: 'profile', icon: User, label: 'Profile' },
    { id: 'preferences', icon: Paintbrush, label: 'Preferences' },
    { id: 'notifications', icon: Bell, label: 'Notifications' },
    { id: 'security', icon: Shield, label: 'Security' }
  ];

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 pb-20 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="border-b border-white/5 pb-6">
        <h1 className="text-3xl font-display font-medium tracking-tight mb-2">Settings</h1>
        <p className="text-white/60">Manage your profile details, security preferences, and application behavior.</p>
      </div>

      {successMsg && (
        <div className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl">
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          <p className="text-emerald-400 text-sm font-medium">{successMsg}</p>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-8">
        {/* Settings Navigation */}
        <div className="w-full md:w-64 space-y-1 shrink-0">
          {tabs.map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors text-left ${
                activeTab === tab.id ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
               <tab.icon className="w-4 h-4" />
               {tab.label}
            </button>
          ))}
        </div>

        {/* Settings Content */}
        <div className="flex-1 space-y-8">
          
          {/* PROFILE SECTION */}
          {activeTab === 'profile' && (
            <section className="bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden shadow-lg">
              <div className="p-6 border-b border-white/5">
                <h2 className="text-lg font-medium">Profile Information</h2>
                <p className="text-sm text-white/60">Update your account's profile information and details.</p>
              </div>
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-3xl font-medium border-2 border-emerald-500/30">
                    {(user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <button disabled className="px-4 py-2 bg-white/5 text-white/50 text-sm font-medium rounded-lg mb-2 cursor-not-allowed">
                      Managed by Google
                    </button>
                    <p className="text-xs text-white/40">Your avatar is synced with your Google account.</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid gap-2">
                    <label className="text-sm font-medium text-white/80">Display Name</label>
                    <input 
                      type="text" 
                      value={profileForm.display_name} 
                      onChange={e => setProfileForm(p => ({ ...p, display_name: e.target.value }))}
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all"
                    />
                  </div>
                  <div className="grid gap-2">
                    <label className="text-sm font-medium text-white/80">Email</label>
                    <input 
                      type="email" 
                      value={user?.email || ''} 
                      disabled
                      className="w-full bg-white/5 border border-white/5 rounded-lg px-4 py-2.5 text-white/50 cursor-not-allowed"
                    />
                  </div>
                  <div className="grid gap-2">
                    <label className="text-sm font-medium text-white/80">Bio</label>
                    <textarea 
                      rows={3}
                      value={profileForm.bio}
                      onChange={e => setProfileForm(p => ({ ...p, bio: e.target.value }))}
                      placeholder="Tell us a little about yourself"
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all resize-none"
                    />
                  </div>
                </div>
              </div>
              <div className="bg-white/5 p-4 flex justify-end">
                <button 
                  onClick={handleSaveProfile}
                  disabled={mutation.isPending}
                  className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                >
                  {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Profile'}
                </button>
              </div>
            </section>
          )}

          {/* PREFERENCES SECTION */}
          {activeTab === 'preferences' && (
            <section className="bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden shadow-lg">
              <div className="p-6 border-b border-white/5">
                <h2 className="text-lg font-medium">Application Preferences</h2>
                <p className="text-sm text-white/60">Customize default generation settings and UI behaviors.</p>
              </div>
              <div className="p-6 space-y-6">
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-white/80">Default Resolution</label>
                  <select 
                    value={prefsForm.default_resolution}
                    onChange={e => setPrefsForm(p => ({ ...p, default_resolution: e.target.value }))}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 appearance-none"
                  >
                    <option value="1024x1024">Standard (1024x1024)</option>
                    <option value="2048x2048">High (2048x2048)</option>
                    <option value="4096x4096">Ultra (4096x4096)</option>
                  </select>
                </div>
                
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-white/80">Default Style Preset</label>
                  <select 
                    value={prefsForm.default_style}
                    onChange={e => setPrefsForm(p => ({ ...p, default_style: e.target.value }))}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 appearance-none"
                  >
                    <option value="studio-pro">Studio Pro</option>
                    <option value="minimalist">Minimalist</option>
                    <option value="gradient-pop">Gradient Pop</option>
                    <option value="sunset-golden">Sunset Golden</option>
                  </select>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <input 
                    type="checkbox" 
                    id="compact_gallery"
                    checked={prefsForm.compact_gallery_view}
                    onChange={e => setPrefsForm(p => ({ ...p, compact_gallery_view: e.target.checked }))}
                    className="w-4 h-4 rounded appearance-none border border-white/20 checked:bg-emerald-500 checked:border-emerald-500 flex items-center justify-center relative cursor-pointer
                      after:content-[''] after:absolute after:hidden checked:after:block after:w-1.5 after:h-2.5 after:border-r-2 after:border-b-2 after:border-black after:rotate-45 after:-translate-y-[2px]"
                  />
                  <label htmlFor="compact_gallery" className="text-sm text-white/80 cursor-pointer select-none">
                    Use compact cards in Gallery View
                  </label>
                </div>
                
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    id="show_tips"
                    checked={prefsForm.show_generation_tips}
                    onChange={e => setPrefsForm(p => ({ ...p, show_generation_tips: e.target.checked }))}
                    className="w-4 h-4 rounded appearance-none border border-white/20 checked:bg-emerald-500 checked:border-emerald-500 flex items-center justify-center relative cursor-pointer
                      after:content-[''] after:absolute after:hidden checked:after:block after:w-1.5 after:h-2.5 after:border-r-2 after:border-b-2 after:border-black after:rotate-45 after:-translate-y-[2px]"
                  />
                  <label htmlFor="show_tips" className="text-sm text-white/80 cursor-pointer select-none">
                    Show generation tips and premium warnings
                  </label>
                </div>
              </div>
              <div className="bg-white/5 p-4 flex justify-end">
                <button 
                  onClick={handleSavePrefs}
                  disabled={mutation.isPending}
                  className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                >
                  {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Preferences'}
                </button>
              </div>
            </section>
          )}

          {/* NOTIFICATIONS SECTION */}
          {activeTab === 'notifications' && (
            <section className="bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden shadow-lg">
              <div className="p-6 border-b border-white/5">
                <h2 className="text-lg font-medium">Notification Settings</h2>
                <p className="text-sm text-white/60">Choose what emails you receive from NexTxAi.</p>
              </div>
              <div className="p-6 space-y-5">
                 <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-white/90">Generation Complete</h3>
                      <p className="text-xs text-white/50 mt-1">Receive an email when your image finishes generating</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked={notifsForm.generation_complete_email} onChange={e => setNotifsForm(n => ({...n, generation_complete_email: e.target.checked}))} />
                      <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                    </label>
                 </div>
                 <div className="h-px bg-white/5" />
                 <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-white/90">Product Updates</h3>
                      <p className="text-xs text-white/50 mt-1">Hear about new styles, preset packs, and features</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked={notifsForm.product_updates} onChange={e => setNotifsForm(n => ({...n, product_updates: e.target.checked}))} />
                      <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                    </label>
                 </div>
                 <div className="h-px bg-white/5" />
                 <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-white/90">Security Alerts</h3>
                      <p className="text-xs text-white/50 mt-1">Critical alerts about your account security</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked={notifsForm.security_alerts} disabled />
                      <div className="w-11 h-6 bg-emerald-500 opacity-50 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                    </label>
                 </div>
              </div>
              <div className="bg-white/5 p-4 flex justify-end">
                <button 
                  onClick={handleSaveNotifs}
                  disabled={mutation.isPending}
                  className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                >
                  {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Notifications'}
                </button>
              </div>
            </section>
          )}

          {/* SECURITY SECTION */}
          {activeTab === 'security' && (
            <section className="bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden shadow-lg">
              <div className="p-6 border-b border-white/5">
                <h2 className="text-lg font-medium">Security & Authentication</h2>
                <p className="text-sm text-white/60">Manage your linked accounts and password.</p>
              </div>
              <div className="p-6">
                <div className="flex items-center gap-4 p-4 border border-white/10 bg-black/40 rounded-xl mb-4">
                  <div className="bg-white text-black p-2 rounded-full w-10 h-10 flex items-center justify-center font-bold text-lg">G</div>
                  <div>
                    <h3 className="text-sm font-medium">Google OAuth</h3>
                    <p className="text-xs text-white/50">Connected as {user?.email}</p>
                  </div>
                  <div className="ml-auto flex items-center gap-1 text-emerald-400 text-xs font-medium bg-emerald-400/10 px-2 py-1 rounded">
                    <Check className="w-3 h-3" /> Active
                  </div>
                </div>
                <p className="text-sm text-white/40">Since you use Google to sign in, passwords and 2FA are managed through your Google Account settings.</p>
              </div>
            </section>
          )}

        </div>
      </div>
    </div>
  );
}
