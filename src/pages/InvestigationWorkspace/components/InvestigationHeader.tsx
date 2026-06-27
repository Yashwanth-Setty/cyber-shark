import { motion } from 'framer-motion'
import {
  Briefcase, User, FolderOpen, Gauge, Calendar, Clock, Building2,
  TrendingUp, TrendingDown, Minus, CheckCircle, Download, Shield,
  Tag, X,
} from 'lucide-react'
import { ExportButton } from '@/components/ui'
import { AnimatedCounter } from './motion'
import { INVESTIGATION_STATUS_CONFIG, type InvestigationStatus } from '@/design/tokens'
import {
  TAG_CATEGORY_CONFIG, INCIDENT_BRIEF_SECTIONS, INVESTIGATION_PROGRESS_STEPS,
  type WorkspaceCase, type IncidentBriefSection,
} from '@/data/investigationWorkspaceData'
import type { ThreatLevel } from '@/store'
import clsx from 'clsx'
import { format, formatDistanceToNow } from 'date-fns'

const SEVERITY_STYLE: Record<string, string> = {
  critical: 'text-red-600 dark:text-red-400 bg-red-500/10',
  high: 'text-orange-600 dark:text-orange-400 bg-orange-500/10',
  medium: 'text-amber-600 dark:text-amber-400 bg-amber-500/10',
  low: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
}

function InfoMetricCard({
  label,
  value,
  icon: Icon,
  accent,
  className,
}: {
  label: string
  value: React.ReactNode
  icon: React.ElementType
  accent?: boolean
  className?: string
}) {
  return (
    <div className={clsx(
      'rounded-xl bg-[var(--cs-surface)] p-4 shadow-enterprise transition-shadow hover:shadow-enterprise-lg',
      className,
    )}>
      <div className="flex items-center gap-2 mb-2">
        <Icon size={12} className="text-[var(--cs-text-muted)]" aria-hidden />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)]">{label}</span>
      </div>
      <div className={clsx(
        'text-sm font-semibold leading-snug',
        accent ? 'text-[var(--cs-accent)] font-mono' : 'text-[var(--cs-text)]',
      )}>
        {value}
      </div>
    </div>
  )
}

function RiskCenterPanel({
  score,
  confidence,
  priority,
  trend,
}: {
  score: number
  confidence: number
  priority: string
  trend: 'up' | 'down' | 'stable'
}) {
  const level = score >= 80 ? 'Critical' : score >= 60 ? 'High' : score >= 40 ? 'Elevated' : 'Low'
  const levelColor = score >= 80 ? '#dc2626' : score >= 60 ? '#ea580c' : score >= 40 ? '#d97706' : '#059669'
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus
  const trendLabel = trend === 'up' ? 'Rising' : trend === 'down' ? 'Declining' : 'Stable'
  const trendColor = trend === 'up' ? 'text-red-600 dark:text-red-400' : trend === 'down' ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--cs-text-muted)]'

  return (
    <div className="h-full rounded-xl bg-[var(--cs-surface)] p-5 shadow-enterprise">
      <div className="flex items-center gap-2 mb-4">
        <Shield size={13} className="text-[var(--cs-accent)]" />
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--cs-text-muted)]">Risk Center</span>
      </div>

      <div className="mb-4">
        <div className="flex items-baseline gap-2">
          <motion.span
            className="text-3xl font-bold tabular-nums"
            style={{ color: levelColor }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            {score}
          </motion.span>
          <span className="text-xs text-[var(--cs-text-muted)]">/ 100</span>
        </div>
        <div className="text-xs font-semibold mt-0.5" style={{ color: levelColor }}>{level} Threat</div>
        <div className="mt-3 h-1.5 rounded-full bg-[var(--cs-accent-muted)] overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: levelColor }}
            initial={{ width: 0 }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-[var(--cs-card)] px-3 py-2.5">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)]">Confidence</div>
          <div className="text-sm font-bold text-[var(--cs-text)] mt-0.5">{confidence}%</div>
        </div>
        <div className="rounded-lg bg-[var(--cs-card)] px-3 py-2.5">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)]">Priority</div>
          <div className="text-sm font-bold text-[var(--cs-accent)] mt-0.5">{priority}</div>
        </div>
        <div className="col-span-2 rounded-lg bg-[var(--cs-card)] px-3 py-2.5 flex items-center justify-between">
          <div>
            <div className="text-[9px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)]">Trend</div>
            <div className={clsx('text-sm font-semibold mt-0.5 flex items-center gap-1', trendColor)}>
              <TrendIcon size={14} />{trendLabel}
            </div>
          </div>
          <div className="text-[10px] text-[var(--cs-text-muted)]">Last 24h</div>
        </div>
      </div>
    </div>
  )
}

export function StructuredIncidentBrief({
  sections = INCIDENT_BRIEF_SECTIONS,
  compact = false,
}: {
  sections?: IncidentBriefSection[]
  compact?: boolean
}) {
  return (
    <div className={clsx('grid gap-4', compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4')}>
      {sections.map((section, i) => (
        <motion.div
          key={section.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05, duration: 0.22 }}
          className="rounded-xl bg-[var(--cs-surface)] p-4 shadow-enterprise"
        >
          <div className="text-xs font-semibold text-[var(--cs-text)] mb-3">{section.title}</div>
          <ul className="space-y-2">
            {section.points.map((point) => (
              <li key={point} className="flex gap-2 text-[11px] text-[var(--cs-text-secondary)] leading-relaxed">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-[var(--cs-accent)] flex-shrink-0" />
                {point}
              </li>
            ))}
          </ul>
        </motion.div>
      ))}
    </div>
  )
}

function CategorizedTags({
  workspaceTags,
  industry,
  onRemoveTag,
  newTag,
  onNewTagChange,
  onAddTag,
}: {
  workspaceTags: string[]
  industry: string
  onRemoveTag: (tag: string) => void
  newTag: string
  onNewTagChange: (v: string) => void
  onAddTag: () => void
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Tag size={12} className="text-[var(--cs-text-muted)]" />
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--cs-text-muted)]">Classification</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {TAG_CATEGORY_CONFIG.map(({ category, label, tags: categoryTags }) => {
          const visible = category === 'industry'
            ? [industry]
            : categoryTags.filter((t) => workspaceTags.includes(t))
          const removable = category !== 'industry'
          return (
            <div key={category} className="rounded-xl bg-[var(--cs-surface)] p-4 shadow-enterprise">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)] mb-2.5">{label}</div>
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {visible.length > 0 ? visible.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[var(--cs-accent)] bg-[var(--cs-accent-muted)] rounded-md"
                  >
                    {tag}
                    {removable && (
                      <button onClick={() => onRemoveTag(tag)} aria-label={`Remove ${tag}`} className="opacity-60 hover:opacity-100">
                        <X size={8} />
                      </button>
                    )}
                  </span>
                )) : (
                  <span className="text-[10px] text-[var(--cs-text-muted)]">—</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex items-center gap-2">
        <input
          value={newTag}
          onChange={(e) => onNewTagChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onAddTag()}
          placeholder="Add classification tag…"
          className="flex-1 max-w-xs cyber-input text-xs py-2"
        />
      </div>
    </div>
  )
}

function ProgressStepper({ progressStep }: { progressStep: number }) {
  return (
    <div className="flex items-center gap-0 overflow-x-auto pb-1">
      {INVESTIGATION_PROGRESS_STEPS.map((label, i) => {
        const done = i <= progressStep
        const active = i === progressStep
        return (
          <div key={label} className="flex items-center flex-shrink-0">
            <div className={clsx(
              'flex items-center gap-2 px-3 py-2 rounded-lg text-[10px] font-medium transition-colors',
              done ? 'text-[var(--cs-accent)]' : 'text-[var(--cs-text-muted)]',
              active && 'bg-[var(--cs-accent-muted)]',
            )}>
              <span className={clsx(
                'w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0',
                done ? 'bg-[var(--cs-accent)] text-white' : 'bg-[var(--cs-card)] text-[var(--cs-text-muted)]',
              )}>
                {done ? <CheckCircle size={10} /> : <span className="text-[9px]">{i + 1}</span>}
              </span>
              <span className="hidden md:inline whitespace-nowrap">{label}</span>
            </div>
            {i < INVESTIGATION_PROGRESS_STEPS.length - 1 && (
              <div className={clsx('w-6 h-px mx-1 flex-shrink-0', done ? 'bg-[var(--cs-accent)]/40' : 'bg-[var(--cs-border)]')} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export interface InvestigationHeaderProps {
  caseData: WorkspaceCase
  owner: string
  evidenceCount: number
  confidence: number
  priority: string
  trend: 'up' | 'down' | 'stable'
  businessImpact: string
  industry: string
  lastUpdated: Date
  workspaceStatus: InvestigationStatus
  workspaceSeverity: ThreatLevel
  workspaceTags: string[]
  reviewed: boolean
  progressStep: number
  newTag: string
  onStatusChange: (status: InvestigationStatus) => void
  onSeverityChange: (severity: ThreatLevel) => void
  onRemoveTag: (tag: string) => void
  onNewTagChange: (v: string) => void
  onAddTag: () => void
  onToggleReviewed: () => void
  onExportReport: () => void
}

export function InvestigationHeader({
  caseData,
  owner,
  evidenceCount,
  confidence,
  priority,
  trend,
  businessImpact,
  industry,
  lastUpdated,
  workspaceStatus,
  workspaceSeverity,
  workspaceTags,
  reviewed,
  progressStep,
  newTag,
  onStatusChange,
  onSeverityChange,
  onRemoveTag,
  onNewTagChange,
  onAddTag,
  onToggleReviewed,
  onExportReport,
}: InvestigationHeaderProps) {
  const statusCfg = INVESTIGATION_STATUS_CONFIG[workspaceStatus]

  return (
    <header className="px-8 pt-8 pb-7 bg-cyber-surface shadow-enterprise">
      <div className="grid grid-cols-12 gap-6 lg:gap-8">
        {/* Case Identity — cols 1-7 */}
        <section className="col-span-12 lg:col-span-7 space-y-5" aria-label="Case identity">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[var(--cs-accent-muted)] text-[11px] font-mono font-semibold text-[var(--cs-accent)]">
              {caseData.caseId}
            </span>
            <select
              value={workspaceStatus}
              onChange={(e) => onStatusChange(e.target.value as InvestigationStatus)}
              className={clsx(
                'text-[11px] font-semibold px-3 py-1 rounded-md cursor-pointer appearance-none',
                statusCfg.bg, statusCfg.color,
              )}
              aria-label="Investigation status"
            >
              {(Object.keys(INVESTIGATION_STATUS_CONFIG) as InvestigationStatus[]).map((s) => (
                <option key={s} value={s}>{INVESTIGATION_STATUS_CONFIG[s].label}</option>
              ))}
            </select>
            <select
              value={workspaceSeverity}
              onChange={(e) => onSeverityChange(e.target.value as ThreatLevel)}
              className={clsx(
                'text-[11px] font-semibold px-3 py-1 rounded-md cursor-pointer capitalize appearance-none',
                SEVERITY_STYLE[workspaceSeverity] ?? SEVERITY_STYLE.medium,
              )}
              aria-label="Severity"
            >
              {(['critical', 'high', 'medium', 'low'] as const).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[var(--cs-text)] tracking-tight leading-tight">
              {caseData.title}
            </h1>
            <p className="text-sm text-[var(--cs-text-secondary)] mt-2 max-w-2xl leading-relaxed">
              {caseData.subtitle}
            </p>
          </div>
        </section>

        {/* Risk Center — cols 8-10 */}
        <section className="col-span-12 sm:col-span-6 lg:col-span-3" aria-label="Risk center">
          <RiskCenterPanel
            score={caseData.overallRiskScore}
            confidence={confidence}
            priority={priority}
            trend={trend}
          />
        </section>

        {/* Primary Actions — cols 11-12 */}
        <section className="col-span-12 sm:col-span-6 lg:col-span-2 flex flex-col gap-3" aria-label="Primary actions">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--cs-text-muted)] mb-1">Actions</div>
          <ExportButton label="Export Report" onClick={onExportReport} />
          <button
            onClick={onToggleReviewed}
            className={clsx(
              'w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all',
              reviewed
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-enterprise'
                : 'bg-[var(--cs-surface)] text-[var(--cs-text-secondary)] shadow-enterprise hover:shadow-enterprise-lg',
            )}
          >
            <CheckCircle size={14} />
            {reviewed ? 'Reviewed' : 'Mark Reviewed'}
          </button>
          <div className="mt-auto rounded-xl bg-[var(--cs-surface)] p-4 shadow-enterprise">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)]">Threat Score</div>
            <div className="flex items-center gap-2 mt-1">
              <Download size={12} className="text-[var(--cs-text-muted)]" />
              <span className="text-[11px] text-[var(--cs-text-secondary)]">Report ready for export</span>
            </div>
          </div>
        </section>

        {/* Investigation Summary — full width */}
        <section className="col-span-12 space-y-8 pt-2" aria-label="Investigation summary">
          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-[var(--cs-text-muted)] mb-4">
              Investigation Metrics
            </h2>
            <div className="grid grid-cols-12 gap-4">
              <InfoMetricCard label="Case" value={caseData.caseId} icon={Briefcase} accent className="col-span-6 sm:col-span-4 lg:col-span-3" />
              <InfoMetricCard label="Owner" value={owner} icon={User} className="col-span-6 sm:col-span-4 lg:col-span-2" />
              <InfoMetricCard
                label="Evidence"
                value={<><AnimatedCounter value={evidenceCount} /> items</>}
                icon={FolderOpen}
                className="col-span-6 sm:col-span-4 lg:col-span-2"
              />
              <InfoMetricCard label="Confidence" value={`${confidence}%`} icon={Gauge} className="col-span-6 sm:col-span-4 lg:col-span-2" />
              <InfoMetricCard label="Created" value={format(caseData.createdAt, 'MMM d, HH:mm')} icon={Calendar} className="col-span-6 sm:col-span-4 lg:col-span-2" />
              <InfoMetricCard label="Updated" value={formatDistanceToNow(lastUpdated, { addSuffix: true })} icon={Clock} className="col-span-6 sm:col-span-4 lg:col-span-2" />
              <InfoMetricCard label="Business Impact" value={businessImpact} icon={Building2} className="col-span-12" />
            </div>
          </div>

          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-[var(--cs-text-muted)] mb-4">
              AI Investigation Brief
            </h2>
            <StructuredIncidentBrief />
          </div>

          <CategorizedTags
            workspaceTags={workspaceTags}
            industry={industry}
            onRemoveTag={onRemoveTag}
            newTag={newTag}
            onNewTagChange={onNewTagChange}
            onAddTag={onAddTag}
          />

          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-[var(--cs-text-muted)] mb-4">
              Investigation Progress
            </h2>
            <ProgressStepper progressStep={progressStep} />
          </div>
        </section>
      </div>
    </header>
  )
}
