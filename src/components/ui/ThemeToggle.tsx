import { Moon, Sun, Contrast } from 'lucide-react'
import { useStore } from '@/store'
import type { ThemeMode } from '@/design/themes'
import clsx from 'clsx'

const CYCLE: ThemeMode[] = ['dark', 'light', 'high-contrast']

const LABELS: Record<ThemeMode, string> = {
  dark: 'Dark mode',
  light: 'Light mode',
  'high-contrast': 'High contrast mode',
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useStore()

  const cycle = () => {
    const idx = CYCLE.indexOf(theme)
    setTheme(CYCLE[(idx + 1) % CYCLE.length])
  }

  const Icon = theme === 'light' ? Sun : theme === 'high-contrast' ? Contrast : Moon

  return (
    <button
      onClick={cycle}
      className={clsx(
        'p-2 rounded-md transition-colors',
        'text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-accent-muted)]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-focus)]',
        className,
      )}
      aria-label={LABELS[theme]}
      title={LABELS[theme]}
    >
      <Icon size={15} />
    </button>
  )
}
