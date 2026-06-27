/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: 'var(--cs-bg)',
          surface: 'var(--cs-surface)',
          elevated: 'var(--cs-elevated)',
          card: 'var(--cs-card)',
          border: 'var(--cs-border)',
          blue: '#2563eb',
          cyan: '#0891b2',
          purple: '#7c3aed',
          green: '#059669',
          yellow: '#d97706',
          red: '#dc2626',
          orange: '#ea580c',
          text: 'var(--cs-text)',
          muted: 'var(--cs-text-muted)',
          'muted-light': 'var(--cs-text-secondary)',
          accent: 'var(--cs-accent)',
        },
      },
      spacing: {
        '4.5': '1.125rem',
        '18': '4.5rem',
      },
      borderRadius: {
        enterprise: '12px',
      },
      boxShadow: {
        enterprise: 'var(--cs-shadow-md)',
        'enterprise-lg': 'var(--cs-shadow-lg)',
        'enterprise-hover': 'var(--cs-shadow-hover)',
      },
      transitionDuration: {
        enterprise: '180ms',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
}
