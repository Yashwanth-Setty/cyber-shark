import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, LayoutDashboard, Camera, Globe, Mail, FileText,
  ScrollText, Shield, Bot, History, Settings, ArrowRight, Command, X, Zap, Sparkles, FolderSearch, FileBarChart,
} from 'lucide-react'
import { useStore } from '@/store'
import { shouldIgnoreGlobalShortcut } from '@/lib/keyboard'
import clsx from 'clsx'

const COMMANDS = [
  { id: 'investigation', label: 'Investigation Workspace', icon: FolderSearch, category: 'Navigate' },
  { id: 'dashboard', label: 'Go to Dashboard', icon: LayoutDashboard, category: 'Navigate' },
  { id: 'screenshot', label: 'Screenshot Analysis', icon: Camera, category: 'Navigate' },
  { id: 'url', label: 'URL Analysis', icon: Globe, category: 'Navigate' },
  { id: 'email', label: 'Email Analysis', icon: Mail, category: 'Navigate' },
  { id: 'document', label: 'Document Analysis', icon: FileText, category: 'Navigate' },
  { id: 'logs', label: 'Log Investigation', icon: ScrollText, category: 'Navigate' },
  { id: 'threat-intel', label: 'Threat Intelligence', icon: Shield, category: 'Navigate' },
  { id: 'assistant', label: 'Security Assistant', icon: Bot, category: 'Navigate' },
  { id: 'history', label: 'Investigation History', icon: History, category: 'Navigate' },
  { id: 'report', label: 'Report Preview', icon: FileBarChart, category: 'Navigate' },
  { id: 'settings', label: 'Settings', icon: Settings, category: 'Navigate' },
]

const QUICK_ACTIONS = [
  { id: 'investigate', label: 'Open Investigation Workspace', icon: FolderSearch, category: 'Action', page: 'investigation' },
  { id: 'scan-url', label: 'Quick URL Scan', icon: Globe, category: 'Action', page: 'url' },
  { id: 'scan-email', label: 'Analyze Email', icon: Mail, category: 'Action', page: 'email' },
  { id: 'chat', label: 'Ask Security AI', icon: Bot, category: 'Action', page: 'assistant' },
  { id: 'ioc', label: 'Search IOC', icon: Shield, category: 'Action', page: 'threat-intel' },
]

export function CommandPalette() {
  const commandPaletteOpen = useStore((s) => s.commandPaletteOpen)
  const newInvestigationModalOpen = useStore((s) => s.newInvestigationModalOpen)
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen)
  const setActivePage = useStore((s) => s.setActivePage)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (newInvestigationModalOpen) return
      if (shouldIgnoreGlobalShortcut(e)) return
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(!commandPaletteOpen)
      }
      if (e.key === 'Escape') setCommandPaletteOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [commandPaletteOpen, newInvestigationModalOpen, setCommandPaletteOpen])

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('')
      setSelected(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [commandPaletteOpen])

  const allItems = [...QUICK_ACTIONS, ...COMMANDS]
  const filtered = query
    ? allItems.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))
    : allItems

  const grouped = filtered.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = []
    acc[item.category].push(item)
    return acc
  }, {} as Record<string, typeof allItems>)

  const flatFiltered = Object.values(grouped).flat()

  const handleSelect = (item: (typeof allItems)[number]) => {
    if ('page' in item && typeof item.page === 'string') {
      setActivePage(item.page)
    } else {
      setActivePage(item.id)
    }
    setCommandPaletteOpen(false)
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!commandPaletteOpen) return
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelected((s) => Math.min(s + 1, flatFiltered.length - 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelected((s) => Math.max(s - 1, 0)) }
      if (e.key === 'Enter' && flatFiltered[selected]) handleSelect(flatFiltered[selected])
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [commandPaletteOpen, selected, flatFiltered])

  let flatIndex = 0

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50"
            onClick={() => setCommandPaletteOpen(false)}
          />
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: -24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -24, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-[600px] glass-card rounded-2xl shadow-2xl overflow-hidden pointer-events-auto border border-white/10"
              style={{ boxShadow: '0 25px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(6,182,212,0.1), 0 0 40px rgba(59,130,246,0.08)' }}
            >
              <div className="flex items-center gap-3 px-4 py-4 border-b border-white/[0.06] bg-gradient-to-r from-cyan-500/5 to-purple-500/5">
                <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                  <Sparkles size={16} className="text-cyan-400" />
                </div>
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setSelected(0) }}
                  placeholder="Search modules, run scans, ask AI..."
                  className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-600 outline-none"
                />
                {query && (
                  <button onClick={() => setQuery('')} className="text-slate-600 hover:text-slate-400 transition-colors">
                    <X size={14} />
                  </button>
                )}
                <kbd className="px-2 py-1 bg-cyber-bg/80 border border-white/10 rounded-lg text-[10px] font-mono text-slate-600">Esc</kbd>
              </div>

              <div className="max-h-80 overflow-y-auto py-2">
                {Object.keys(grouped).length === 0 ? (
                  <div className="py-12 text-center">
                    <Search size={24} className="text-slate-600 mx-auto mb-2" />
                    <p className="text-sm text-slate-500">No results for "{query}"</p>
                  </div>
                ) : (
                  Object.entries(grouped).map(([category, items]) => (
                    <div key={category}>
                      <div className="px-4 py-2 flex items-center gap-2">
                        {category === 'Action' ? <Zap size={10} className="text-yellow-400" /> : <Command size={10} className="text-cyan-400" />}
                        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.15em]">{category}</span>
                      </div>
                      {items.map((item) => {
                        const idx = flatIndex++
                        const Icon = item.icon
                        const isSelected = selected === idx
                        return (
                          <button
                            key={item.id}
                            onClick={() => handleSelect(item)}
                            onMouseEnter={() => setSelected(idx)}
                            className={clsx(
                              'w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-all mx-1 rounded-xl',
                              isSelected
                                ? 'bg-gradient-to-r from-blue-600/25 to-cyan-500/10 text-slate-100 border border-cyan-500/20'
                                : 'text-slate-400 hover:bg-white/[0.03] border border-transparent',
                            )}
                            style={{ width: 'calc(100% - 8px)' }}
                          >
                            <div className={clsx(
                              'p-2 rounded-xl border transition-colors',
                              isSelected ? 'bg-cyan-500/15 border-cyan-500/25' : 'bg-white/[0.03] border-white/5',
                            )}>
                              <Icon size={14} className={isSelected ? 'text-cyan-400' : 'text-slate-500'} />
                            </div>
                            <span className="flex-1 text-left font-medium">{item.label}</span>
                            {isSelected && (
                              <div className="flex items-center gap-1 text-[10px] text-cyan-400">
                                <span>Open</span>
                                <ArrowRight size={12} />
                              </div>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between px-4 py-2.5 border-t border-white/[0.06] bg-cyber-bg/40">
                <div className="flex items-center gap-4 text-[10px] text-slate-600">
                  <span className="flex items-center gap-1.5"><kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded-md">↑↓</kbd> Navigate</span>
                  <span className="flex items-center gap-1.5"><kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded-md">↵</kbd> Select</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-600">
                  <Command size={10} />
                  <span>K to toggle · Cyber Shark</span>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}
