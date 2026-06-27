import { motion } from 'framer-motion'
import { CheckCircle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AnalysisTimeline, type TimelineStep } from './index'

export function ScanProgress({
  title,
  subtitle,
  steps,
  currentStep,
  icon: Icon,
}: {
  title: string
  subtitle?: string
  steps: string[]
  currentStep: number
  icon: LucideIcon
}) {
  const timelineSteps: TimelineStep[] = steps.map((label, i) => ({
    label,
    status: i < currentStep ? 'complete' : i === currentStep ? 'active' : 'pending',
  }))

  return (
    <div className="max-w-xl mx-auto rounded-lg bg-[var(--cs-surface)] p-6 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--cs-accent-muted)] flex items-center justify-center">
          <motion.div animate={{ opacity: [0.7, 1, 0.7] }} transition={{ repeat: Infinity, duration: 1.5 }}>
            <Icon size={17} className="text-[var(--cs-accent)]" />
          </motion.div>
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--cs-text)]">{title}</p>
          {subtitle && <p className="text-xs text-[var(--cs-text-muted)] font-mono truncate max-w-md">{subtitle}</p>}
        </div>
      </div>

      <div className="h-1 rounded-full bg-[var(--cs-accent-muted)] overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-[var(--cs-accent)]"
          animate={{ width: `${(currentStep / steps.length) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <AnalysisTimeline steps={timelineSteps} />

      <div className="flex items-center gap-2 text-[11px] text-[var(--cs-text-muted)]">
        <CheckCircle size={12} className={cn(currentStep >= steps.length ? 'text-emerald-500' : 'opacity-40')} />
        Step {Math.min(currentStep + 1, steps.length)} of {steps.length}
      </div>
    </div>
  )
}
