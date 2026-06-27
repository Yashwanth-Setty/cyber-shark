import { motion } from 'framer-motion'
import { format, formatDistanceToNow } from 'date-fns'
import { Download, CheckCircle, Plus } from 'lucide-react'
import { INVESTIGATION_STATUS_CONFIG, type InvestigationStatus } from '@/design/tokens'
import { Button, Badge } from '@/components/ui/shadcn'
import { cn } from '@/lib/utils'
import type { WorkspaceCase } from '@/data/investigationWorkspaceData'
import type { ThreatLevel } from '@/store'

interface IncidentHeaderProps {
  caseData: WorkspaceCase
  owner: string
  evidenceCount: number
  lastUpdated: Date
  reviewed: boolean
  workspaceStatus: InvestigationStatus
  workspaceSeverity: ThreatLevel
  onStatusChange: (s: InvestigationStatus) => void
  onSeverityChange: (s: ThreatLevel) => void
  onExport: () => void
  onToggleReviewed: () => void
  onNewInvestigation: () => void
}

const SEVERITY_VARIANT: Record<string, 'critical' | 'high' | 'medium' | 'low'> = {
  critical: 'critical', high: 'high', medium: 'medium', low: 'low',
}

function MetaItem({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--cs-text-muted)]">{label}</div>
      <div className={cn('text-sm font-medium text-[var(--cs-text)] mt-0.5 truncate', mono && 'font-mono text-[var(--cs-accent)]')}>
        {value}
      </div>
    </div>
  )
}

export function IncidentHeader({
  caseData, owner, evidenceCount, lastUpdated,
  reviewed, workspaceStatus, workspaceSeverity,
  onStatusChange, onSeverityChange, onExport, onToggleReviewed, onNewInvestigation,
}: IncidentHeaderProps) {
  const statusCfg = INVESTIGATION_STATUS_CONFIG[workspaceStatus]
  const scoreColor = caseData.overallRiskScore >= 80 ? 'text-red-600 dark:text-red-400' : 'text-orange-600 dark:text-orange-400'

  return (
    <header className="bg-[var(--cs-surface)] px-6 py-6 shadow-sm">
      <div className="grid grid-cols-12 gap-6 items-start max-w-[1600px]">
        <div className="col-span-12 lg:col-span-8 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[var(--cs-accent)]">{caseData.caseId}</span>
            <Badge variant={SEVERITY_VARIANT[workspaceSeverity] ?? 'medium'} className="capitalize">{workspaceSeverity}</Badge>
            <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-md', statusCfg.bg, statusCfg.color)}>
              {statusCfg.label}
            </span>
          </div>
          <h1 className="text-xl font-bold text-[var(--cs-text)] tracking-tight leading-tight">{caseData.title}</h1>
          <p className="text-sm text-[var(--cs-text-secondary)]">{caseData.subtitle}</p>
        </div>

        <div className="col-span-12 lg:col-span-4 flex items-start justify-end gap-2">
          <Button size="sm" onClick={onNewInvestigation} className="gap-1.5">
            <Plus size={14} /> New Investigation
          </Button>
          <Button variant="secondary" size="sm" onClick={onExport}>
            <Download size={14} /> Export
          </Button>
          <Button
            variant={reviewed ? 'default' : 'secondary'}
            size="sm"
            onClick={onToggleReviewed}
            className={reviewed ? 'bg-emerald-600 hover:brightness-110' : ''}
          >
            <CheckCircle size={14} />
            {reviewed ? 'Reviewed' : 'Mark Reviewed'}
          </Button>
        </div>

        <div className="col-span-12 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-6 pt-2">
          <MetaItem label="Risk Score" value={<span className={cn('text-lg font-bold tabular-nums', scoreColor)}>{caseData.overallRiskScore}</span>} />
          <MetaItem label="Owner" value={owner} />
          <MetaItem label="Evidence" value={`${evidenceCount} items`} />
          <MetaItem label="Created" value={format(caseData.createdAt, 'MMM d, HH:mm')} />
          <MetaItem label="Last Updated" value={formatDistanceToNow(lastUpdated, { addSuffix: true })} />
          <div className="min-w-0">
            <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--cs-text-muted)]">Status</div>
            <select
              value={workspaceStatus}
              onChange={(e) => onStatusChange(e.target.value as InvestigationStatus)}
              className="mt-1 h-8 w-full cs-input text-xs font-medium capitalize"
            >
              {(Object.keys(INVESTIGATION_STATUS_CONFIG) as InvestigationStatus[]).map((s) => (
                <option key={s} value={s}>{INVESTIGATION_STATUS_CONFIG[s].label}</option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--cs-text-muted)]">Severity</div>
            <select
              value={workspaceSeverity}
              onChange={(e) => onSeverityChange(e.target.value as ThreatLevel)}
              className="mt-1 h-8 w-full cs-input text-xs font-medium capitalize"
            >
              {(['critical', 'high', 'medium', 'low'] as const).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  )
}

export function TabStrip({
  active,
  onChange,
}: {
  active: string
  onChange: (tab: string) => void
}) {
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'evidence', label: 'Evidence' },
    { id: 'timeline', label: 'Timeline' },
    { id: 'iocs', label: 'IOCs' },
    { id: 'mitre', label: 'MITRE' },
    { id: 'report', label: 'Report' },
  ]

  return (
    <nav
      className="sticky top-0 z-20 flex items-end gap-0 px-6 bg-[var(--cs-surface)] shadow-sm"
      aria-label="Investigation tabs"
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative px-4 py-3 text-xs font-medium transition-all duration-200',
              isActive
                ? 'text-[var(--cs-accent)] font-semibold bg-[var(--cs-elevated)] rounded-t-md'
                : 'text-[var(--cs-text-muted)] hover:text-[var(--cs-text-secondary)]',
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            {tab.label}
            {isActive && (
              <motion.span
                layoutId="ws-tab-indicator"
                className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[var(--cs-accent)]"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
          </button>
        )
      })}
    </nav>
  )
}
