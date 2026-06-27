import { useState } from 'react'
import { motion } from 'framer-motion'
import { History, Search, Pin, Globe, Mail, FileText, Camera, ScrollText, Shield, Clock, Download, Trash2, Filter } from 'lucide-react'
import { useStore } from '@/store'
import { ThreatBadge, RiskScore } from '@/components/ui'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'
import type { ThreatLevel } from '@/store'

const TYPE_ICON: Record<string, React.ElementType> = {
  url: Globe,
  email: Mail,
  document: FileText,
  screenshot: Camera,
  log: ScrollText,
  ioc: Shield,
}

const FILTER_OPTIONS = ['All', 'Critical', 'High', 'Medium', 'Low', 'Pinned']

export function HistoryPage() {
  const { investigations, togglePin } = useStore()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  const filtered = investigations.filter((inv) => {
    const matchSearch =
      inv.title.toLowerCase().includes(search.toLowerCase()) ||
      inv.summary.toLowerCase().includes(search.toLowerCase()) ||
      (inv.tags || []).some((t) => t.toLowerCase().includes(search.toLowerCase()))

    const matchFilter =
      filter === 'All' ? true :
      filter === 'Pinned' ? !!inv.pinned :
      inv.threatLevel === filter.toLowerCase()

    return matchSearch && matchFilter
  })

  const stats = {
    critical: investigations.filter((i) => i.threatLevel === 'critical').length,
    high: investigations.filter((i) => i.threatLevel === 'high').length,
    total: investigations.length,
    pinned: investigations.filter((i) => i.pinned).length,
  }

  return (
    <div className="p-6 space-y-6 min-h-full">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-slate-500/15 border border-slate-500/25 flex items-center justify-center">
          <History size={17} className="text-slate-400" />
        </div>
        <div>
          <h2 className="text-base font-bold text-white">Investigation History</h2>
          <p className="text-xs text-slate-500">All past analyses, reports, and findings</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total', value: stats.total, color: 'text-slate-300' },
          { label: 'Critical', value: stats.critical, color: 'text-red-400' },
          { label: 'High', value: stats.high, color: 'text-orange-400' },
          { label: 'Pinned', value: stats.pinned, color: 'text-yellow-400' },
        ].map((s) => (
          <div key={s.label} className="cyber-card text-center">
            <div className={clsx('text-xl font-bold', s.color)}>{s.value}</div>
            <div className="text-[10px] text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Search + Filter */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search investigations, IOCs, tags..."
            className="cyber-input pl-9"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Filter size={12} className="text-slate-500" />
          {FILTER_OPTIONS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                filter === f
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-500 hover:text-slate-300 hover:bg-white/5 border border-transparent',
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="cyber-card py-12 text-center">
            <History size={28} className="text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-500">No investigations match your filter</p>
          </div>
        ) : (
          filtered.map((inv, i) => {
            const Icon = TYPE_ICON[inv.type] || Shield
            return (
              <motion.div
                key={inv.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center gap-4 p-4 bg-[#131c2e] border border-[#1e2d45] rounded-xl hover:border-[#2a3d5a] transition-all group cursor-pointer"
              >
                <RiskScore score={inv.riskScore} size="sm" animated={false} />

                <div className={clsx(
                  'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
                  inv.threatLevel === 'critical' ? 'bg-red-500/15' :
                  inv.threatLevel === 'high' ? 'bg-orange-500/15' :
                  inv.threatLevel === 'medium' ? 'bg-yellow-500/15' : 'bg-green-500/15',
                )}>
                  <Icon size={15} className="text-slate-400" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    {inv.pinned && <Pin size={10} className="text-yellow-400 flex-shrink-0" />}
                    <p className="text-sm font-semibold text-slate-200 truncate">{inv.title}</p>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{inv.summary}</p>
                  {inv.tags && inv.tags.length > 0 && (
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {inv.tags.map((tag) => (
                        <span key={tag} className="text-[9px] px-1.5 py-0.5 bg-[#1e2d45] text-slate-500 rounded font-mono">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <ThreatBadge level={inv.threatLevel as ThreatLevel} size="sm" />
                  <div className="flex items-center gap-1 text-[10px] text-slate-600">
                    <Clock size={9} />
                    {formatDistanceToNow(inv.timestamp, { addSuffix: true })}
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); togglePin(inv.id) }}
                    className={clsx('p-1.5 rounded-lg hover:bg-white/10 transition-colors', inv.pinned ? 'text-yellow-400' : 'text-slate-600 hover:text-slate-300')}
                    title={inv.pinned ? 'Unpin' : 'Pin'}
                  >
                    <Pin size={12} />
                  </button>
                  <button className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-slate-600 hover:text-slate-300" title="Export">
                    <Download size={12} />
                  </button>
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </div>
  )
}
