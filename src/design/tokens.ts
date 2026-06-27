/** Cyber Shark design tokens — single source of truth for the design system */

export const tokens = {
  colors: {
    bg: '#0a0d14',
    surface: '#0f1520',
    card: '#131c2e',
    border: '#1e2d45',
    borderSubtle: 'rgba(255,255,255,0.06)',
    text: '#e2e8f0',
    textMuted: '#94a3b8',
    textDim: '#64748b',
    accent: {
      cyan: '#06b6d4',
      blue: '#3b82f6',
      purple: '#8b5cf6',
    },
    threat: {
      critical: '#ef4444',
      high: '#f97316',
      medium: '#eab308',
      low: '#10b981',
      info: '#3b82f6',
    },
  },
  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
  },
  radius: {
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.25rem',
    '2xl': '1rem',
  },
  shadow: {
    sm: '0 2px 8px rgba(0,0,0,0.25)',
    md: '0 8px 24px rgba(0,0,0,0.35)',
    lg: '0 16px 48px rgba(0,0,0,0.45)',
    glow: '0 0 24px rgba(6,182,212,0.15)',
  },
  typography: {
    fontSans: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    size: {
      xs: '0.625rem',
      sm: '0.75rem',
      base: '0.875rem',
      lg: '1rem',
      xl: '1.25rem',
    },
  },
  transition: {
    fast: '150ms ease',
    base: '200ms ease',
    slow: '300ms ease',
  },
} as const

export type InvestigationStatus = 'open' | 'in-progress' | 'contained' | 'closed'

export const INVESTIGATION_STATUS_CONFIG: Record<InvestigationStatus, { label: string; color: string; bg: string }> = {
  open: { label: 'Open', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10' },
  'in-progress': { label: 'In Progress', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10' },
  contained: { label: 'Contained', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-500/10' },
  closed: { label: 'Closed', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10' },
}

/** 4px base spacing scale */
export const spacing = {
  0: '0',
  1: '0.25rem',  // 4px
  2: '0.5rem',   // 8px
  3: '0.75rem',  // 12px
  4: '1rem',     // 16px
  5: '1.25rem',  // 20px
  6: '1.5rem',   // 24px
  8: '2rem',     // 32px
  10: '2.5rem',  // 40px
  12: '3rem',    // 48px
} as const
