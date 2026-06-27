import { motion } from 'framer-motion'
import clsx from 'clsx'

interface TabItem<T extends string> {
  id: T
  label: string
}

interface WorkspaceTabsProps<T extends string> {
  tabs: TabItem<T>[]
  active: T
  onChange: (id: T) => void
}

export function WorkspaceTabs<T extends string>({ tabs, active, onChange }: WorkspaceTabsProps<T>) {
  return (
    <nav
      className="flex items-end gap-1 px-8 pt-1 bg-cyber-surface shadow-enterprise"
      aria-label="Investigation tabs"
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={clsx(
              'relative px-5 py-3.5 text-xs whitespace-nowrap transition-all duration-200 rounded-t-lg',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-cyber-surface',
              isActive
                ? 'font-bold text-[var(--cs-accent)] bg-[var(--cs-elevated)] shadow-enterprise'
                : 'font-medium text-[var(--cs-text-muted)] hover:text-[var(--cs-text-secondary)] hover:bg-[var(--cs-accent-muted)]/50',
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            {tab.label}
            {isActive && (
              <motion.span
                layoutId="workspace-tab-underline"
                className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[var(--cs-accent)]"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            )}
          </button>
        )
      })}
    </nav>
  )
}
