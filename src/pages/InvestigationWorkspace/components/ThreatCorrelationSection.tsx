import { useState } from 'react'
import { motion } from 'framer-motion'
import { Radar, Clock, ChevronRight } from 'lucide-react'
import { GlassCard } from '@/components/ui'
import { CorrelationGraph } from './CorrelationGraph'
import { WorkspaceIOCRadar } from './WorkspaceIOCRadar'
import { ThreatBadge } from '@/components/ui'
import clsx from 'clsx'
import type { ThreatLevel } from '@/store'

interface TimelineEvent {
  id: string
  time: string
  title: string
  description: string
  severity: ThreatLevel
  source: string
  evidenceTitle?: string
}

interface ThreatCorrelationSectionProps {
  selectedId: string
  onSelectEvidence: (id: string) => void
  iocCount: number
  timeline: TimelineEvent[]
  onViewFullTimeline?: () => void
  compact?: boolean
  showHeader?: boolean
  showGraph?: boolean
  showRadar?: boolean
  showTimeline?: boolean
}

export function ThreatCorrelationSection({
  selectedId,
  onSelectEvidence,
  iocCount,
  timeline,
  onViewFullTimeline,
  compact = false,
  showHeader = true,
  showGraph = true,
  showRadar = true,
  showTimeline = true,
}: ThreatCorrelationSectionProps) {
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null)
  const displayTimeline = compact ? timeline.slice(-5) : timeline

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.05 }}
      className="space-y-8"
    >
      {showHeader && (
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--cs-text)]">Threat Correlation</h2>
            <p className="text-xs text-[var(--cs-text-muted)] mt-1">Evidence relationships, IOC distribution, and attack sequence</p>
          </div>
        </div>
      )}

      {(showGraph || showRadar) && (
        <div className={clsx(
          'grid gap-8',
          showGraph && showRadar ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1',
        )}>
          {showGraph && (
            <GlassCard hover={false} className="!p-6">
              <h3 className="text-sm font-semibold text-[var(--cs-text)] mb-5">Evidence Correlation</h3>
              <CorrelationGraph activeId={selectedId} onSelect={onSelectEvidence} />
            </GlassCard>
          )}
          {showRadar && (
            <GlassCard hover={false} className="!p-6">
              <WorkspaceIOCRadar activeCount={iocCount} />
            </GlassCard>
          )}
        </div>
      )}

      {showTimeline && (
      <GlassCard hover={false} className="!p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-[var(--cs-accent)]" />
            <h3 className="text-sm font-semibold text-[var(--cs-text)]">Attack Timeline</h3>
          </div>
          {compact && onViewFullTimeline && (
            <button
              onClick={onViewFullTimeline}
              className="text-[11px] font-medium text-[var(--cs-accent)] hover:underline flex items-center gap-1"
            >
              View full timeline <ChevronRight size={12} />
            </button>
          )}
        </div>
        <div className="relative pl-8">
          <div className="absolute left-3 top-0 bottom-0 w-px bg-[var(--cs-border)]" />
          {displayTimeline.map((event, i) => {
            const key = event.id + i
            const isSelected = selectedEvent === key
            return (
              <motion.button
                key={key}
                type="button"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04, duration: 0.22 }}
                onClick={() => setSelectedEvent(isSelected ? null : key)}
                className="relative block w-full text-left pb-6 last:pb-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-focus)] rounded-lg"
              >
                <div className={clsx(
                  'absolute -left-5 top-2 w-2.5 h-2.5 rounded-full transition-colors',
                  isSelected ? 'bg-[var(--cs-accent)]' : 'bg-[var(--cs-surface)] ring-2 ring-[var(--cs-border)]',
                )} />
                <div className={clsx(
                  'ml-4 p-4 rounded-lg transition-all duration-200',
                  isSelected ? 'bg-[var(--cs-accent-muted)] shadow-enterprise' : 'bg-[var(--cs-surface)] hover:shadow-enterprise hover:-translate-y-0.5',
                )}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-mono text-[var(--cs-accent)]">{event.time}</span>
                    <ThreatBadge level={event.severity as 'critical' | 'high' | 'medium' | 'low' | 'info'} size="sm" />
                    <span className="text-[10px] text-[var(--cs-text-muted)] ml-auto">{event.source}</span>
                  </div>
                  <div className="text-sm font-medium text-[var(--cs-text)]">{event.title}</div>
                  <div className="text-xs text-[var(--cs-text-secondary)] mt-1">{event.description}</div>
                  {event.evidenceTitle && (
                    <div className="text-[10px] text-[var(--cs-text-muted)] mt-2 flex items-center gap-1">
                      <Radar size={10} />{event.evidenceTitle}
                    </div>
                  )}
                </div>
              </motion.button>
            )
          })}
        </div>
      </GlassCard>
      )}
    </motion.section>
  )
}
