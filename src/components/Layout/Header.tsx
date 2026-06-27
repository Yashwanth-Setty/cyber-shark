import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, Bell, Download, RefreshCw, Command, Sparkles,
  AlertTriangle, Info, CheckCircle, X, Clock, Shield, Keyboard, Plus,
} from 'lucide-react'
import { useStore } from '@/store'
import { PAGE_META } from '@/config/navigation'
import Breadcrumbs from '@/components/Layout/Breadcrumbs'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { Button } from '@/components/ui/shadcn'
import { useToast } from '@/components/ui/ToastProvider'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

export function Header() {
  const {
    activePage, setCommandPaletteOpen, setShortcutsOpen, setCopilotOpen,
    notifications, markAllRead, setNewInvestigationModalOpen,
  } = useStore()
  const [showNotifications, setShowNotifications] = useState(false)
  const toast = useToast()
  const pageInfo = PAGE_META[activePage] || PAGE_META.dashboard
  const unreadCount = notifications.filter((n) => !n.read).length

  const notifIcon = (type: string) => {
    switch (type) {
      case 'threat': return <AlertTriangle size={14} className="text-red-500 flex-shrink-0" />
      case 'warning': return <AlertTriangle size={14} className="text-amber-500 flex-shrink-0" />
      case 'success': return <CheckCircle size={14} className="text-emerald-500 flex-shrink-0" />
      default: return <Info size={14} className="text-[var(--cs-accent)] flex-shrink-0" />
    }
  }

  return (
    <header className="h-12 flex-shrink-0 flex items-center px-5 gap-4 bg-[var(--cs-surface)] shadow-sm z-40">
      <div className="flex-1 min-w-0">
        <Breadcrumbs />
        <div className="flex items-baseline gap-2 mt-0.5">
          <h1 className="text-sm font-semibold text-[var(--cs-text)] truncate">{pageInfo.title}</h1>
          <span className="text-[11px] text-[var(--cs-text-muted)] hidden sm:block truncate">{pageInfo.subtitle}</span>
        </div>
      </div>

      <button
        onClick={() => setCommandPaletteOpen(true)}
        className="hidden md:flex items-center gap-2 max-w-xs flex-1 px-3 py-1.5 rounded-md bg-[var(--cs-bg)] text-[var(--cs-text-muted)] hover:text-[var(--cs-text-secondary)] transition-colors text-sm shadow-sm"
        aria-label="Open command palette"
      >
        <Search size={13} />
        <span className="text-xs flex-1 text-left">Search…</span>
        <kbd className="text-[10px] font-mono">⌘K</kbd>
      </button>

      <div className="flex items-center gap-1">
        <Button size="sm" onClick={() => setNewInvestigationModalOpen(true)} className="gap-1.5 hidden sm:flex">
          <Plus size={14} />
          New Investigation
        </Button>
        <Button variant="ghost" size="icon" onClick={() => setNewInvestigationModalOpen(true)} className="sm:hidden" aria-label="New Investigation">
          <Plus size={16} />
        </Button>

        <Button variant="ghost" size="sm" onClick={() => setCopilotOpen(true)} className="gap-1.5">
          <Sparkles size={15} />
          <span className="hidden lg:inline">AI Copilot</span>
        </Button>

        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="md:hidden p-2 rounded-md hover:bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]"
          aria-label="Search"
        >
          <Search size={16} />
        </button>

        <button
          onClick={() => toast.info('Data refreshed', 'SOC metrics updated')}
          className="p-2 rounded-md hover:bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]"
          aria-label="Refresh"
        >
          <RefreshCw size={15} />
        </button>

        <button
          onClick={() => {
            const blob = new Blob(['Cyber Shark Report'], { type: 'text/plain' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `cyber-shark-report-${Date.now()}.txt`
            a.click()
            URL.revokeObjectURL(url)
            toast.success('Report exported')
          }}
          className="p-2 rounded-md hover:bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)] hidden sm:block"
          aria-label="Export"
        >
          <Download size={15} />
        </button>

        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-md hover:bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]"
            aria-label="Notifications"
          >
            <Bell size={15} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute right-0 top-11 w-96 rounded-lg bg-[var(--cs-card)] shadow-lg z-50 overflow-hidden"
                >
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-sm font-semibold text-[var(--cs-text)]">Alerts</span>
                    <button onClick={markAllRead} className="text-[11px] text-[var(--cs-accent)]">Mark read</button>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.map((n) => (
                      <div key={n.id} className={clsx('px-4 py-3', !n.read && 'bg-[var(--cs-accent-muted)]/40')}>
                        <div className="flex gap-2">
                          {notifIcon(n.type)}
                          <div>
                            <div className="text-xs font-semibold text-[var(--cs-text)]">{n.title}</div>
                            <div className="text-[11px] text-[var(--cs-text-secondary)] mt-0.5">{n.message}</div>
                            <div className="text-[10px] text-[var(--cs-text-muted)] mt-1 flex items-center gap-1">
                              <Clock size={9} />{formatDistanceToNow(n.timestamp, { addSuffix: true })}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <ThemeToggle />

        <button
          onClick={() => setShortcutsOpen(true)}
          className="hidden lg:flex p-2 rounded-md hover:bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]"
          aria-label="Shortcuts"
        >
          <Keyboard size={15} />
        </button>

        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden lg:flex p-2 rounded-md hover:bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]"
          aria-label="Command palette"
        >
          <Command size={15} />
        </button>
      </div>
    </header>
  )
}
