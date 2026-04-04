'use client';

import { User, Bell, Shield, Paintbrush } from 'lucide-react';
import { useSession } from 'next-auth/react';

export default function SettingsPage() {
  const { data: session } = useSession();

  return (
    <div className="p-8 space-y-8 pb-20 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="border-b border-white/5 pb-6">
        <h1 className="text-3xl font-display font-medium tracking-tight mb-2">Settings</h1>
        <p className="text-white/60">Manage your profile details, security preferences, and application behavior.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Settings Navigation (Static for now) */}
        <div className="w-full md:w-64 space-y-1 shrink-0">
          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium bg-white/10 text-white rounded-lg transition-colors text-left">
            <User className="w-4 h-4" />
            Profile
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-white/60 hover:bg-white/5 hover:text-white rounded-lg transition-colors text-left">
            <Paintbrush className="w-4 h-4" />
            Preferences
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-white/60 hover:bg-white/5 hover:text-white rounded-lg transition-colors text-left">
            <Bell className="w-4 h-4" />
            Notifications
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-white/60 hover:bg-white/5 hover:text-white rounded-lg transition-colors text-left">
            <Shield className="w-4 h-4" />
            Security
          </button>
        </div>

        {/* Settings Content */}
        <div className="flex-1 space-y-8">
          
          {/* Profile Section */}
          <section className="bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-white/5">
              <h2 className="text-lg font-medium">Profile Information</h2>
              <p className="text-sm text-white/60">Update your account's profile information and email address.</p>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Avatar Mock */}
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-3xl font-medium border-2 border-emerald-500/30">
                  {session?.user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div>
                  <button className="px-4 py-2 bg-white/10 hover:bg-white/15 text-sm font-medium rounded-lg transition-colors mb-2">
                    Change Avatar
                  </button>
                  <p className="text-xs text-white/40">JPG, GIF or PNG. Max size of 800K</p>
                </div>
              </div>

              {/* Form Fields */}
              <div className="space-y-4">
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-white/80">Display Name</label>
                  <input 
                    type="text" 
                    defaultValue={session?.user?.name || ''} 
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all"
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-white/80">Email</label>
                  <input 
                    type="email" 
                    defaultValue={session?.user?.email || ''} 
                    disabled
                    className="w-full bg-white/5 border border-white/5 rounded-lg px-4 py-2.5 text-white/50 cursor-not-allowed"
                  />
                  <p className="text-xs text-white/40">Emails are managed via your Google Account.</p>
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium text-white/80">Bio</label>
                  <textarea 
                    rows={3}
                    placeholder="Tell us a little about yourself"
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white/5 p-4 py-3 flex justify-end">
              <button className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-medium rounded-lg transition-colors">
                Save Changes
              </button>
            </div>
          </section>

          {/* Preferences Stub */}
          <section className="bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden opacity-50 pointer-events-none">
            <div className="p-6 border-b border-white/5">
              <h2 className="text-lg font-medium">Application Preferences</h2>
              <p className="text-sm text-white/60">Customize default generation settings.</p>
            </div>
            <div className="p-6">
              <p className="text-sm text-center text-white/40 py-8">Select 'Preferences' from the menu to configure.</p>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
