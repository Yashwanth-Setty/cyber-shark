import { motion } from 'framer-motion'
import { useStore } from '@/store'
import { CyberSharkLogo } from '@/components/ui'
import { NAV_GROUPS } from '@/config/navigation'
import { ICON_RAIL_ITEMS } from '@/config/iconRail'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/shadcn/tooltip'
import { cn } from '@/lib/utils'
import clsx from 'clsx'
import { User, Search, Sparkles } from 'lucide-react'

export function IconRail() {
  const {
    activePage, setActivePage,
    navExpanded, toggleNavExpanded,
    setCommandPaletteOpen, setCopilotOpen,
  } = useStore()

  const handleItem = (item: typeof ICON_RAIL_ITEMS[number]) => {
    if (item.action === 'command-palette') {
      setCommandPaletteOpen(true)
      return
    }
    if (item.action === 'copilot') {
      setCopilotOpen(true)
      return
    }
    if (item.pageId) setActivePage(item.pageId)
  }

  const isActive = (item: typeof ICON_RAIL_ITEMS[number]) => {
    if (item.pageId) return activePage === item.pageId
    return false
  }

  return (
    <TooltipProvider>
      <motion.aside
        initial={false}
        animate={{ width: navExpanded ? 240 : 72 }}
        transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
        className="flex-shrink-0 flex flex-col h-full bg-[var(--cs-surface)] shadow-sm z-50 overflow-hidden"
        aria-label="Application navigation"
      >
        {/* Logo */}
        <button
          onClick={toggleNavExpanded}
          className="flex items-center gap-3 h-14 px-4 flex-shrink-0 hover:bg-[var(--cs-accent-muted)]/50 transition-colors w-full"
          aria-label={navExpanded ? 'Collapse navigation' : 'Expand navigation'}
        >
          <CyberSharkLogo size="sm" />
          {navExpanded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-left min-w-0"
            >
              <div className="text-sm font-semibold text-[var(--cs-text)] truncate">Cyber Shark</div>
              <div className="text-[10px] text-[var(--cs-text-muted)]">Enterprise SOC</div>
            </motion.div>
          )}
        </button>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-2">
          {navExpanded ? (
            <>
              <div className="px-2 mb-2 space-y-0.5">
                <button
                  onClick={() => setCommandPaletteOpen(true)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-[var(--cs-text-secondary)] hover:bg-[var(--cs-accent-muted)]/60"
                >
                  <Search size={16} className="ml-1" />
                  <span>Search</span>
                </button>
                <button
                  onClick={() => setCopilotOpen(true)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-[var(--cs-text-secondary)] hover:bg-[var(--cs-accent-muted)]/60"
                >
                  <Sparkles size={16} className="ml-1" />
                  <span>AI Copilot</span>
                </button>
              </div>
              {NAV_GROUPS.map((group) => (
              <div key={group.id} className="mb-4 px-2">
                <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)]">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const active = activePage === item.id
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActivePage(item.id)}
                        className={clsx(
                          'relative w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                          active
                            ? 'bg-[var(--cs-accent-muted)] text-[var(--cs-accent)] font-medium'
                            : 'text-[var(--cs-text-secondary)] hover:bg-[var(--cs-accent-muted)]/60 hover:text-[var(--cs-text)]',
                        )}
                      >
                        {active && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-[var(--cs-accent)] shadow-[0_0_8px_var(--cs-accent)]" />
                        )}
                        <Icon size={16} className="flex-shrink-0 ml-1" />
                        <span className="truncate text-[13px]">{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
              ))}
            </>
          ) : (
            <div className="flex flex-col items-center gap-1 px-2">
              {ICON_RAIL_ITEMS.map((item) => {
                const Icon = item.icon
                const active = isActive(item)
                return (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => handleItem(item)}
                        className={cn(
                          'relative w-12 h-10 flex items-center justify-center rounded-md transition-colors',
                          active
                            ? 'bg-[var(--cs-accent-muted)] text-[var(--cs-accent)]'
                            : 'text-[var(--cs-text-muted)] hover:bg-[var(--cs-accent-muted)]/60 hover:text-[var(--cs-text)]',
                        )}
                        aria-current={active ? 'page' : undefined}
                      >
                        {active && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-[var(--cs-accent)] shadow-[0_0_8px_var(--cs-accent)]" />
                        )}
                        <Icon size={18} />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                )
              })}
            </div>
          )}
        </nav>

        {/* Profile */}
        <div className="flex-shrink-0 p-3 mt-auto">
          {navExpanded ? (
            <div className="flex items-center gap-3 px-2 py-2 rounded-md">
              <div className="w-8 h-8 rounded-md bg-[var(--cs-accent)] flex items-center justify-center text-[10px] font-bold text-white">
                YS
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-[var(--cs-text)] truncate">Yashwanth Setty</div>
                <div className="text-[10px] text-[var(--cs-text-muted)]">Security Analyst</div>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-500" title="Online" />
            </div>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-12 h-10 mx-auto flex items-center justify-center rounded-md text-[var(--cs-text-muted)] hover:bg-[var(--cs-accent-muted)]">
                  <User size={18} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Yashwanth Setty</TooltipContent>
            </Tooltip>
          )}
        </div>
      </motion.aside>
    </TooltipProvider>
  )
}
