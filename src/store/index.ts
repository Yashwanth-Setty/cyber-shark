import { create } from 'zustand'
import type { InvestigationStatus } from '@/design/tokens'
import { applyTheme, getStoredTheme, THEME_STORAGE_KEY, type ThemeMode } from '@/design/themes'
import { NAV_EXPANDED_KEY } from '@/config/iconRail'

const NAV_EXPANDED_DEFAULT = false
const COPILOT_HEIGHT_DEFAULT = 480

function getStoredNavExpanded(): boolean {
  try {
    return localStorage.getItem(NAV_EXPANDED_KEY) === 'true'
  } catch { return NAV_EXPANDED_DEFAULT }
}

function getStoredCopilotHeight(): number {
  try {
    const v = parseInt(localStorage.getItem('cs-copilot-height') ?? '', 10)
    return Number.isFinite(v) ? v : COPILOT_HEIGHT_DEFAULT
  } catch { return COPILOT_HEIGHT_DEFAULT }
}

export type ThreatLevel = 'critical' | 'high' | 'medium' | 'low' | 'info' | 'clean'

export interface ActivityFeedItem {
  id: string
  type: 'alert' | 'scan' | 'block' | 'investigation'
  title: string
  description: string
  timestamp: Date
  severity?: ThreatLevel
}

export interface Investigation {
  id: string
  type: 'screenshot' | 'url' | 'email' | 'document' | 'log' | 'ioc'
  title: string
  threatLevel: ThreatLevel
  riskScore: number
  timestamp: Date
  summary: string
  pinned?: boolean
  tags?: string[]
}

export interface Notification {
  id: string
  type: 'threat' | 'info' | 'success' | 'warning'
  title: string
  message: string
  timestamp: Date
  read: boolean
}

interface AppState {
  // Theme
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void

  // Navigation
  activePage: string
  setActivePage: (page: string) => void

  // New investigation modal
  newInvestigationModalOpen: boolean
  setNewInvestigationModalOpen: (open: boolean) => void

  // Keyboard shortcuts overlay
  shortcutsOpen: boolean
  setShortcutsOpen: (open: boolean) => void

  // Active investigation highlight
  activeInvestigationId: string
  setActiveInvestigationId: (id: string) => void

  // Investigation workspace metadata
  workspaceStatus: InvestigationStatus
  workspaceSeverity: ThreatLevel
  workspaceTags: string[]
  setWorkspaceStatus: (status: InvestigationStatus) => void
  setWorkspaceSeverity: (severity: ThreatLevel) => void
  addWorkspaceTag: (tag: string) => void
  removeWorkspaceTag: (tag: string) => void

  // Live activity feed (mock)
  activityFeed: ActivityFeedItem[]

  // Command palette
  commandPaletteOpen: boolean
  setCommandPaletteOpen: (open: boolean) => void

  // Navigation rail
  navExpanded: boolean
  setNavExpanded: (open: boolean) => void
  toggleNavExpanded: () => void

  // AI Copilot drawer
  copilotOpen: boolean
  setCopilotOpen: (open: boolean) => void
  copilotHeight: number
  setCopilotHeight: (h: number) => void

  // Notifications
  notifications: Notification[]
  addNotification: (n: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void
  markAllRead: () => void

  // Investigation history
  investigations: Investigation[]
  addInvestigation: (inv: Omit<Investigation, 'id' | 'timestamp'>) => void
  togglePin: (id: string) => void


  // Settings
  settings: {
    apiKeys: {
      openai: string
      claude: string
      gemini: string
      virustotal: string
      abuseipdb: string
      shodan: string
    }
    notifications: boolean
    autoSave: boolean
  }
  updateSettings: (settings: Partial<AppState['settings']>) => void
}

const initialInvestigations: Investigation[] = [
  {
    id: '1',
    type: 'url',
    title: 'http://microsofft-login.ru/secure',
    threatLevel: 'critical',
    riskScore: 96,
    timestamp: new Date(Date.now() - 1000 * 60 * 12),
    summary: 'Typosquatting domain impersonating Microsoft. Active credential harvesting.',
    pinned: true,
    tags: ['phishing', 'credential-harvest', 'typosquat'],
  },
  {
    id: '2',
    type: 'email',
    title: 'PayPal Account Suspended — Action Required',
    threatLevel: 'critical',
    riskScore: 94,
    timestamp: new Date(Date.now() - 1000 * 60 * 45),
    summary: 'BEC-style phishing with spoofed PayPal headers. DMARC fail detected.',
    tags: ['bec', 'phishing', 'paypal'],
  },
  {
    id: '3',
    type: 'document',
    title: 'Invoice_Q2_2025.docx',
    threatLevel: 'high',
    riskScore: 87,
    timestamp: new Date(Date.now() - 1000 * 60 * 90),
    summary: 'Malicious macro found. Attempts PowerShell download cradle execution.',
    tags: ['macro', 'powershell', 'dropper'],
  },
  {
    id: '4',
    type: 'screenshot',
    title: 'Screenshot_amazon_login.png',
    threatLevel: 'high',
    riskScore: 81,
    timestamp: new Date(Date.now() - 1000 * 60 * 180),
    summary: 'Fake Amazon login page with brand impersonation and fake SSL indicator.',
    tags: ['fake-login', 'amazon', 'brand-impersonation'],
  },
  {
    id: '5',
    type: 'log',
    title: 'windows-security-2025-06.evtx',
    threatLevel: 'medium',
    riskScore: 68,
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4),
    summary: 'Brute force attack from 185.220.101.45. 247 failed login attempts.',
    tags: ['brute-force', 'rdp', 'authentication'],
  },
  {
    id: '6',
    type: 'ioc',
    title: '185.220.101.45',
    threatLevel: 'high',
    riskScore: 88,
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6),
    summary: 'Known Tor exit node. Associated with Lazarus Group campaigns.',
    tags: ['tor', 'apt', 'lazarus'],
  },
  {
    id: '7',
    type: 'url',
    title: 'https://cdn-storage.vercel.app/update.exe',
    threatLevel: 'critical',
    riskScore: 99,
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8),
    summary: 'Ransomware payload delivery URL. BlackCat/ALPHV family detected.',
    pinned: true,
    tags: ['ransomware', 'blackcat', 'payload'],
  },
]

const initialNotifications: Notification[] = [
  {
    id: '1',
    type: 'threat',
    title: 'Critical Threat Detected',
    message: 'New ransomware payload identified in Document Analysis',
    timestamp: new Date(Date.now() - 1000 * 60 * 5),
    read: false,
  },
  {
    id: '2',
    type: 'warning',
    title: 'Suspicious URL Blocked',
    message: 'Phishing site identified: microsofft-login.ru',
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    read: false,
  },
  {
    id: '3',
    type: 'info',
    title: 'Threat Intel Updated',
    message: 'New IOC feeds synchronized from 3 sources',
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
    read: true,
  },
]

const initialActivityFeed: ActivityFeedItem[] = [
  { id: 'a1', type: 'alert', title: 'Critical phishing detected', description: 'INV-20250626-0042 — Operation Shadow Invoice', timestamp: new Date(Date.now() - 1000 * 60 * 2), severity: 'critical' },
  { id: 'a2', type: 'block', title: 'IOC blocked at perimeter', description: '185.220.101.45 added to deny list', timestamp: new Date(Date.now() - 1000 * 60 * 8), severity: 'high' },
  { id: 'a3', type: 'scan', title: 'URL scan completed', description: 'microsofft-login.ru — Risk score 96/100', timestamp: new Date(Date.now() - 1000 * 60 * 15), severity: 'critical' },
  { id: 'a4', type: 'investigation', title: 'Evidence uploaded', description: 'Invoice_Q2_Payment.eml added to locker', timestamp: new Date(Date.now() - 1000 * 60 * 22), severity: 'medium' },
  { id: 'a5', type: 'scan', title: 'Document analysis complete', description: 'Malicious macro detected in PDF attachment', timestamp: new Date(Date.now() - 1000 * 60 * 35), severity: 'high' },
  { id: 'a6', type: 'alert', title: 'MITRE mapping updated', description: 'T1566.001, T1059.001, T1078 mapped', timestamp: new Date(Date.now() - 1000 * 60 * 45), severity: 'info' },
]

export const useStore = create<AppState>((set) => ({
  theme: getStoredTheme(),
  setTheme: (theme) => {
    applyTheme(theme)
    try { localStorage.setItem(THEME_STORAGE_KEY, theme) } catch { /* noop */ }
    set({ theme })
  },

  activePage: 'investigation',
  setActivePage: (page) => set({ activePage: page }),

  newInvestigationModalOpen: false,
  setNewInvestigationModalOpen: (open) => set({ newInvestigationModalOpen: open }),

  shortcutsOpen: false,
  setShortcutsOpen: (open) => set({ shortcutsOpen: open }),

  activeInvestigationId: 'INV-20250626-0042',
  setActiveInvestigationId: (id) => set({ activeInvestigationId: id }),

  workspaceStatus: 'in-progress',
  workspaceSeverity: 'critical',
  workspaceTags: ['phishing', 'fin7', 'credential-harvest', 'finance-target'],
  setWorkspaceStatus: (status) => set({ workspaceStatus: status }),
  setWorkspaceSeverity: (severity) => set({ workspaceSeverity: severity }),
  addWorkspaceTag: (tag) =>
    set((s) => ({
      workspaceTags: s.workspaceTags.includes(tag) ? s.workspaceTags : [...s.workspaceTags, tag],
    })),
  removeWorkspaceTag: (tag) =>
    set((s) => ({ workspaceTags: s.workspaceTags.filter((t) => t !== tag) })),

  activityFeed: initialActivityFeed,

  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  navExpanded: getStoredNavExpanded(),
  setNavExpanded: (open) => {
    try { localStorage.setItem(NAV_EXPANDED_KEY, String(open)) } catch { /* noop */ }
    set({ navExpanded: open })
  },
  toggleNavExpanded: () =>
    set((s) => {
      const next = !s.navExpanded
      try { localStorage.setItem(NAV_EXPANDED_KEY, String(next)) } catch { /* noop */ }
      return { navExpanded: next }
    }),

  copilotOpen: false,
  setCopilotOpen: (open) => set({ copilotOpen: open }),
  copilotHeight: getStoredCopilotHeight(),
  setCopilotHeight: (h) => {
    try { localStorage.setItem('cs-copilot-height', String(Math.round(h))) } catch { /* noop */ }
    set({ copilotHeight: h })
  },

  notifications: initialNotifications,
  addNotification: (n) =>
    set((state) => ({
      notifications: [
        {
          ...n,
          id: Date.now().toString(),
          timestamp: new Date(),
          read: false,
        },
        ...state.notifications,
      ],
    })),
  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),

  investigations: initialInvestigations,
  addInvestigation: (inv) =>
    set((state) => ({
      investigations: [
        {
          ...inv,
          id: Date.now().toString(),
          timestamp: new Date(),
        },
        ...state.investigations,
      ],
    })),
  togglePin: (id) =>
    set((state) => ({
      investigations: state.investigations.map((inv) =>
        inv.id === id ? { ...inv, pinned: !inv.pinned } : inv,
      ),
    })),

  settings: {
    apiKeys: {
      openai: '',
      claude: '',
      gemini: '',
      virustotal: '',
      abuseipdb: '',
      shodan: '',
    },
    notifications: true,
    autoSave: true,
  },
  updateSettings: (s) =>
    set((state) => ({ settings: { ...state.settings, ...s } })),
}))
