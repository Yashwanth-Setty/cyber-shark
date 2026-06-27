import { useState } from 'react'
import { motion } from 'framer-motion'
import { Settings, Bell, User, Shield, CheckCircle, Zap } from 'lucide-react'
import { useStore } from '@/store'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { ApiIntegrationsPanel } from '@/pages/Settings/ApiIntegrations'
import clsx from 'clsx'

const SECTION_TABS = ['API Integrations', 'Profile', 'Notifications', 'Security', 'About']

export function SettingsPage() {
  const { theme } = useStore()
  const [activeTab, setActiveTab] = useState('API Integrations')

  return (
    <div className="p-6 space-y-6 min-h-full">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-slate-500/15 border border-slate-500/25 flex items-center justify-center">
          <Settings size={17} className="text-slate-400" />
        </div>
        <div>
          <h2 className="text-base font-bold text-white">Settings</h2>
          <p className="text-xs text-slate-500">Configure API keys, integrations, and preferences</p>
        </div>
      </div>

      <div className="flex gap-1.5 border-b border-[#1e2d45] pb-0">
        {SECTION_TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={clsx(
              'px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-px',
              activeTab === tab
                ? 'text-blue-400 border-blue-500'
                : 'text-slate-500 border-transparent hover:text-slate-300',
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'API Integrations' && <ApiIntegrationsPanel />}

      {activeTab === 'Profile' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="cyber-card">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg shadow-blue-500/20">
                YS
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Yashwanth Setty</h3>
                <p className="text-sm text-slate-400">Security Analyst</p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                  <span className="text-xs text-green-400">Active</span>
                  <span className="text-xs text-slate-600">·</span>
                  <span className="text-xs text-slate-500">Pro License</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[{ label: 'Email', value: 'yashwanthsetty4@gmail.com' }, { label: 'Role', value: 'Security Analyst' }, { label: 'Organization', value: 'Cyber Shark Inc.' }, { label: 'License', value: 'Pro — v2.4.1' }].map((f) => (
                <div key={f.label}>
                  <label className="text-xs text-slate-500 mb-1 block">{f.label}</label>
                  <input defaultValue={f.value} className="cyber-input text-xs" />
                </div>
              ))}
            </div>
          </div>
          <div className="cyber-card">
            <p className="text-sm font-semibold text-[var(--cs-text)] mb-1">Appearance</p>
            <p className="text-xs text-[var(--cs-text-muted)] mb-4">Theme preference is saved locally on this device.</p>
            <div className="flex items-center justify-between p-4 rounded-lg bg-[var(--cs-surface)]">
              <div>
                <p className="text-sm font-medium text-[var(--cs-text)]">Color theme</p>
                <p className="text-xs text-[var(--cs-text-muted)] mt-0.5 capitalize">{theme} mode active</p>
              </div>
              <ThemeToggle />
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'Notifications' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="cyber-card space-y-4">
          {[
            { label: 'Threat Alerts', desc: 'Get notified when critical threats are detected', enabled: true },
            { label: 'Scan Completion', desc: 'Notify when analysis is complete', enabled: true },
            { label: 'Threat Feed Updates', desc: 'New IOCs and threat intelligence', enabled: true },
            { label: 'Weekly Summary', desc: 'Weekly digest of investigation activity', enabled: false },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between p-3 bg-[#0f1520] rounded-lg border border-[#1e2d45]">
              <div>
                <p className="text-sm font-medium text-slate-200">{item.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
              </div>
              <button className={clsx('relative w-10 h-5 rounded-full transition-colors', item.enabled ? 'bg-blue-600' : 'bg-[#1e2d45]')}>
                <div className={clsx('absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all', item.enabled ? 'left-5' : 'left-0.5')} />
              </button>
            </div>
          ))}
        </motion.div>
      )}

      {activeTab === 'Security' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="cyber-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-green-500/15 border border-green-500/25 flex items-center justify-center">
              <Shield size={18} className="text-green-400" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Security Status</p>
              <p className="text-xs text-green-400">All systems secure</p>
            </div>
          </div>
          <div className="space-y-2">
            {[
              { label: 'API Key Storage', status: 'Encrypted locally via Electron safeStorage' },
              { label: 'Data Retention', status: 'Local only — no cloud sync' },
              { label: 'Network Requests', status: 'Only to configured API endpoints' },
              { label: 'Session Timeout', status: '30 minutes inactivity' },
            ].map((s) => (
              <div key={s.label} className="flex items-center justify-between p-3 bg-[#0f1520] rounded-lg border border-[#1e2d45]">
                <p className="text-xs font-medium text-slate-300">{s.label}</p>
                <div className="flex items-center gap-1.5">
                  <CheckCircle size={11} className="text-green-400" />
                  <span className="text-xs text-slate-400">{s.status}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {activeTab === 'About' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="cyber-card">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Zap size={22} className="text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gradient-blue">Cyber Shark</h3>
              <p className="text-xs text-slate-400">AI-Powered Cybersecurity Investigation Platform</p>
              <p className="text-[10px] text-slate-600 mt-0.5">Version 2.4.1 · Build 20250626</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              { label: 'Framework', value: 'React 18 + TypeScript' },
              { label: 'UI Library', value: 'Tailwind CSS + Framer Motion' },
              { label: 'Charts', value: 'Recharts' },
              { label: 'State', value: 'Zustand' },
              { label: 'License', value: 'Pro (Single User)' },
              { label: 'Support', value: 'yashwanthsetty4@gmail.com' },
            ].map((i) => (
              <div key={i.label} className="p-2.5 bg-[#0f1520] rounded-lg border border-[#1e2d45]">
                <div className="text-slate-500 text-[10px]">{i.label}</div>
                <div className="text-slate-200 font-medium mt-0.5">{i.value}</div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
