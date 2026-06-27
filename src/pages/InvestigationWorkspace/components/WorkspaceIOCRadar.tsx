import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Radar } from 'lucide-react'
import clsx from 'clsx'

const RADAR_BLOPS = [
  { x: 62, y: 38, severity: 'critical' as const, label: 'C2 Beacon', delay: 0 },
  { x: 78, y: 55, severity: 'high' as const, label: 'Phishing URL', delay: 0.4 },
  { x: 45, y: 68, severity: 'medium' as const, label: 'Macro Dropper', delay: 0.8 },
  { x: 35, y: 42, severity: 'high' as const, label: 'Tor Exit IP', delay: 1.2 },
  { x: 55, y: 25, severity: 'critical' as const, label: 'Credential Harvest', delay: 1.6 },
]

const LEGEND = [
  { key: 'critical', label: 'Critical', color: 'bg-red-500', count: 2 },
  { key: 'high', label: 'High', color: 'bg-orange-500', count: 2 },
  { key: 'medium', label: 'Medium', color: 'bg-amber-500', count: 1 },
]

export function WorkspaceIOCRadar({ activeCount = 7 }: { activeCount?: number }) {
  const [hovered, setHovered] = useState<number | null>(null)

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 mb-5">
        <Radar size={14} className="text-[var(--cs-accent)]" />
        <span className="text-sm font-semibold text-[var(--cs-text)]">IOC Threat Radar</span>
        <motion.span
          key={activeCount}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="ml-auto text-[11px] font-mono font-semibold text-[var(--cs-accent)]"
        >
          {activeCount} active
        </motion.span>
      </div>

      <div className="relative w-full max-w-[220px] mx-auto aspect-square">
        {[1, 0.66, 0.33].map((scale, i) => (
          <div
            key={i}
            className="absolute inset-0 rounded-full"
            style={{
              transform: `scale(${scale})`,
              boxShadow: 'inset 0 0 0 1px var(--cs-border)',
            }}
          />
        ))}

        <motion.div
          className="absolute inset-0 origin-center pointer-events-none"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 5, ease: 'linear' }}
        >
          <div
            className="absolute top-1/2 left-1/2 w-1/2 h-[2px] origin-left -translate-y-1/2 rounded-full"
            style={{ background: 'linear-gradient(90deg, var(--cs-accent), transparent)' }}
          />
        </motion.div>

        <div className="absolute top-1/2 left-1/2 w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--cs-accent)]" />

        {RADAR_BLOPS.map((b, i) => (
          <div
            key={i}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            <motion.div
              className={clsx(
                'w-2.5 h-2.5 rounded-full cursor-default',
                b.severity === 'critical' ? 'bg-red-500' :
                b.severity === 'high' ? 'bg-orange-500' : 'bg-amber-500',
              )}
              animate={{ scale: hovered === i ? 1.5 : [1, 1.2, 1], opacity: hovered === i ? 1 : [0.7, 1, 0.7] }}
              transition={{ repeat: hovered === i ? 0 : Infinity, duration: 2, delay: b.delay }}
            />
            <AnimatePresence>
              {hovered === i && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-md bg-[var(--cs-card)] shadow-enterprise whitespace-nowrap z-10 pointer-events-none"
                >
                  <div className="text-[10px] font-semibold text-[var(--cs-text)]">{b.label}</div>
                  <div className="text-[9px] text-[var(--cs-text-muted)] capitalize">{b.severity} severity</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t border-[var(--cs-border)]">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)] mb-3">Risk Categories</div>
        <div className="flex flex-wrap gap-4">
          {LEGEND.map((item) => (
            <div key={item.key} className="flex items-center gap-2 text-[11px] text-[var(--cs-text-secondary)]">
              <span className={clsx('w-2 h-2 rounded-full', item.color)} />
              <span>{item.label}</span>
              <span className="text-[var(--cs-text-muted)]">({item.count})</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
