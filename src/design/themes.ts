export type ThemeMode = 'dark' | 'light' | 'high-contrast'

export const THEME_STORAGE_KEY = 'cyber-shark-theme'

/** Semantic tokens applied via data-theme on :root */
export const themeVariables: Record<ThemeMode, Record<string, string>> = {
  dark: {
    '--cs-bg': '#090c12',
    '--cs-surface': '#0e131c',
    '--cs-elevated': '#141b28',
    '--cs-card': '#161f2e',
    '--cs-border': 'rgba(255,255,255,0.06)',
    '--cs-text': '#e8edf4',
    '--cs-text-secondary': '#94a3b8',
    '--cs-text-muted': '#64748b',
    '--cs-accent': '#2563eb',
    '--cs-accent-muted': 'rgba(37,99,235,0.12)',
    '--cs-input-bg': '#141b28',
    '--cs-input-text': '#e8edf4',
    '--cs-input-placeholder': '#64748b',
    '--cs-input-border': 'rgba(255,255,255,0.1)',
    '--cs-shadow-sm': '0 1px 2px rgba(0,0,0,0.35)',
    '--cs-shadow-md': '0 4px 16px rgba(0,0,0,0.35)',
    '--cs-shadow-lg': '0 8px 32px rgba(0,0,0,0.45)',
    '--cs-shadow-hover': '0 8px 24px rgba(0,0,0,0.4)',
    '--cs-focus': 'rgba(37,99,235,0.55)',
    '--cs-shimmer-from': '#161f2e',
    '--cs-shimmer-mid': '#1e293b',
  },
  light: {
    '--cs-bg': '#f4f6f9',
    '--cs-surface': '#ffffff',
    '--cs-elevated': '#ffffff',
    '--cs-card': '#ffffff',
    '--cs-border': 'rgba(15,23,42,0.08)',
    '--cs-text': '#0f172a',
    '--cs-text-secondary': '#475569',
    '--cs-text-muted': '#94a3b8',
    '--cs-accent': '#2563eb',
    '--cs-accent-muted': 'rgba(37,99,235,0.08)',
    '--cs-input-bg': '#ffffff',
    '--cs-input-text': '#0f172a',
    '--cs-input-placeholder': '#94a3b8',
    '--cs-input-border': 'rgba(15,23,42,0.12)',
    '--cs-shadow-sm': '0 1px 2px rgba(15,23,42,0.06)',
    '--cs-shadow-md': '0 4px 16px rgba(15,23,42,0.08)',
    '--cs-shadow-lg': '0 8px 32px rgba(15,23,42,0.1)',
    '--cs-shadow-hover': '0 8px 24px rgba(15,23,42,0.12)',
    '--cs-focus': 'rgba(37,99,235,0.45)',
    '--cs-shimmer-from': '#e2e8f0',
    '--cs-shimmer-mid': '#f1f5f9',
  },
  'high-contrast': {
    '--cs-bg': '#000000',
    '--cs-surface': '#0a0a0a',
    '--cs-elevated': '#141414',
    '--cs-card': '#1a1a1a',
    '--cs-border': 'rgba(255,255,255,0.18)',
    '--cs-text': '#ffffff',
    '--cs-text-secondary': '#e5e5e5',
    '--cs-text-muted': '#a3a3a3',
    '--cs-accent': '#3b82f6',
    '--cs-accent-muted': 'rgba(59,130,246,0.2)',
    '--cs-input-bg': '#141414',
    '--cs-input-text': '#ffffff',
    '--cs-input-placeholder': '#a3a3a3',
    '--cs-input-border': 'rgba(255,255,255,0.2)',
    '--cs-shadow-sm': '0 1px 2px rgba(0,0,0,0.8)',
    '--cs-shadow-md': '0 4px 16px rgba(0,0,0,0.8)',
    '--cs-shadow-lg': '0 8px 32px rgba(0,0,0,0.9)',
    '--cs-shadow-hover': '0 8px 24px rgba(0,0,0,0.85)',
    '--cs-focus': 'rgba(59,130,246,0.8)',
    '--cs-shimmer-from': '#1a1a1a',
    '--cs-shimmer-mid': '#262626',
  },
}

export function applyTheme(mode: ThemeMode) {
  const root = document.documentElement
  root.setAttribute('data-theme', mode)
  const vars = themeVariables[mode]
  Object.entries(vars).forEach(([key, value]) => root.style.setProperty(key, value))
}

export function getStoredTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'high-contrast') return stored
  } catch { /* noop */ }
  return 'dark'
}
