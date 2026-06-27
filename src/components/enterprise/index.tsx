import { Fragment, useState, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { ThreatLevel } from '@/store'
import { cn } from '@/lib/utils'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/shadcn/table'
import { ChevronDown, ChevronRight, Inbox } from 'lucide-react'
import type { ProviderResult } from '@/services/intelligence/types'
import type { IocEnrichmentResult } from '@/services/intelligence/iocEnrichment'

/* ── InvestigationHeader ── */
export function InvestigationHeader({
  icon: Icon,
  title,
  subtitle,
  meta,
  actions,
}: {
  icon: LucideIcon
  title: string
  subtitle: string
  meta?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--cs-border)]">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-[var(--cs-accent-muted)] flex items-center justify-center flex-shrink-0">
          <Icon size={17} className="text-[var(--cs-accent)]" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[var(--cs-text)] tracking-tight">{title}</h2>
          <p className="text-xs text-[var(--cs-text-muted)] mt-0.5">{subtitle}</p>
          {meta && <div className="mt-2 flex flex-wrap gap-2">{meta}</div>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
    </div>
  )
}

/* ── RiskBadge ── */
const THREAT_VARIANT: Record<ThreatLevel, string> = {
  critical: 'bg-red-500/10 text-red-600 dark:text-red-400',
  high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
  medium: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  low: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  info: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  clean: 'bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]',
}

export function RiskBadge({ level, className }: { level: ThreatLevel; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide', THREAT_VARIANT[level], className)}>
      {level}
    </span>
  )
}

/* ── RiskScoreBar ── */
export function RiskScoreBar({ score, className }: { score: number; className?: string }) {
  const color = score >= 85 ? 'bg-red-500' : score >= 70 ? 'bg-orange-500' : score >= 45 ? 'bg-amber-500' : score >= 20 ? 'bg-blue-500' : 'bg-emerald-500'
  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[var(--cs-text-muted)] font-medium uppercase tracking-wider">Risk Score</span>
        <span className="font-mono font-semibold tabular-nums text-[var(--cs-text)]">{score}</span>
      </div>
      <div className="h-1.5 rounded-full bg-[var(--cs-accent-muted)] overflow-hidden">
        <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${Math.min(100, score)}%` }} />
      </div>
    </div>
  )
}

/* ── StatusBadge ── */
const STATUS_STYLES: Record<string, string> = {
  success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  connected: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  'missing-key': 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  missing: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  disabled: 'bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]',
  error: 'bg-red-500/10 text-red-600 dark:text-red-400',
  mocked: 'bg-[var(--cs-accent-muted)] text-[var(--cs-text-secondary)]',
  flagged: 'bg-red-500/10 text-red-600 dark:text-red-400',
  reviewed: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  analyzing: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  new: 'bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]',
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const key = status.toLowerCase().replace(/\s+/g, '-')
  return (
    <span className={cn('inline-flex items-center rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide', STATUS_STYLES[key] ?? STATUS_STYLES.mocked)}>
      {label ?? status}
    </span>
  )
}

/* ── AnalysisSummaryBar ── */
export function AnalysisSummaryBar({
  target,
  targetLabel,
  riskScore,
  threatLevel,
  durationMs,
  tags,
  children,
}: {
  target: string
  targetLabel?: string
  riskScore: number
  threatLevel: ThreatLevel
  durationMs?: number
  tags?: string[]
  children?: ReactNode
}) {
  return (
    <div className="rounded-lg bg-[var(--cs-surface)] p-4 space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-start gap-4">
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <RiskBadge level={threatLevel} />
            {tags?.map((t) => (
              <span key={t} className="text-[10px] px-2 py-0.5 rounded bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]">{t}</span>
            ))}
            {durationMs !== undefined && (
              <span className="text-[10px] text-[var(--cs-text-muted)] tabular-nums">{(durationMs / 1000).toFixed(1)}s</span>
            )}
          </div>
          {targetLabel && <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)]">{targetLabel}</div>}
          <code className="block text-xs font-mono text-[var(--cs-text)] break-all leading-relaxed">{target}</code>
        </div>
        <div className="w-full lg:w-48 flex-shrink-0">
          <RiskScoreBar score={riskScore} />
        </div>
      </div>
      {children}
    </div>
  )
}

/* ── ActionToolbar ── */
export function ActionToolbar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {children}
    </div>
  )
}

/* ── SectionCard ── */
export function SectionCard({
  title,
  description,
  action,
  children,
  collapsible,
  defaultOpen = true,
  empty,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  collapsible?: boolean
  defaultOpen?: boolean
  empty?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen && !empty)
  if (empty) return null

  const header = (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--cs-border)]">
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-[var(--cs-text)]">{title}</h3>
        {description && <p className="text-[11px] text-[var(--cs-text-muted)] mt-0.5">{description}</p>}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {action}
        {collapsible && (
          <button type="button" onClick={() => setOpen(!open)} className="p-1 text-[var(--cs-text-muted)] hover:text-[var(--cs-text)]">
            {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        )}
      </div>
    </div>
  )

  return (
    <section className="rounded-lg bg-[var(--cs-surface)] overflow-hidden">
      {collapsible ? (
        <button type="button" className="w-full text-left" onClick={() => setOpen(!open)}>{header}</button>
      ) : header}
      {(!collapsible || open) && <div className="p-4">{children}</div>}
    </section>
  )
}

/* ── EmptyState ── */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <Icon size={20} className="text-[var(--cs-text-muted)] mb-3" />
      <p className="text-sm font-medium text-[var(--cs-text-secondary)]">{title}</p>
      {description && <p className="text-xs text-[var(--cs-text-muted)] mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

/* ── MetadataTable ── */
export function MetadataTable({ rows }: { rows: { label: string; value: string | number }[] }) {
  if (!rows.length) return <EmptyState icon={Inbox} title="No metadata available" />
  return (
    <Table>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.label}>
            <TableCell className="w-[140px] text-[11px] font-medium text-[var(--cs-text-muted)]">{row.label}</TableCell>
            <TableCell className="font-mono text-xs text-[var(--cs-text)] break-all">{String(row.value)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/* ── FindingsSummary ── */
export interface FindingItem {
  label: string
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info'
  detail: string
}

export function FindingsSummary({ findings }: { findings: FindingItem[] }) {
  if (!findings.length) return null
  const sevColor = (s: FindingItem['severity']) =>
    s === 'critical' || s === 'high' ? 'text-red-600 dark:text-red-400' : s === 'medium' ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--cs-text-secondary)]'

  return (
    <ul className="space-y-2">
      {findings.map((f, i) => (
        <li key={i} className="flex gap-3 text-xs">
          <span className={cn('font-semibold min-w-[100px] flex-shrink-0', sevColor(f.severity))}>{f.label}</span>
          <span className="text-[var(--cs-text-secondary)] leading-relaxed">{f.detail}</span>
        </li>
      ))}
    </ul>
  )
}

/* ── IOCResultsTable ── */
export function IOCResultsTable({
  iocs,
  onCopy,
}: {
  iocs: { type: string; value: string; severity: string }[]
  onCopy?: (value: string) => void
}) {
  if (!iocs.length) {
    return <EmptyState icon={Inbox} title="No IOCs extracted" description="Indicators will appear after analysis completes." />
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24">Type</TableHead>
          <TableHead>Value</TableHead>
          <TableHead className="w-24">Severity</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {iocs.map((ioc) => (
          <TableRow key={`${ioc.type}-${ioc.value}`}>
            <TableCell><StatusBadge status={ioc.type} label={ioc.type} /></TableCell>
            <TableCell>
              <button type="button" className="font-mono text-xs text-[var(--cs-text)] break-all text-left hover:text-[var(--cs-accent)]" onClick={() => onCopy?.(ioc.value)}>
                {ioc.value}
              </button>
            </TableCell>
            <TableCell><RiskBadge level={(ioc.severity === 'critical' ? 'critical' : ioc.severity === 'high' ? 'high' : ioc.severity === 'medium' ? 'medium' : 'low') as ThreatLevel} /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/* ── ProviderResultTable ── */
const PROVIDER_LABELS: Record<ProviderResult['status'], string> = {
  success: 'Success',
  'missing-key': 'Missing Key',
  disabled: 'Disabled',
  error: 'Error',
  mocked: 'Mocked',
}

export function ProviderResultTable({ providers }: { providers: ProviderResult[] }) {
  if (!providers.length) return null
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Provider</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Summary</TableHead>
          <TableHead className="w-16 text-right">ms</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {providers.map((p) => (
          <TableRow key={p.providerId}>
            <TableCell className="font-medium text-[var(--cs-text)]">{p.providerName}</TableCell>
            <TableCell><StatusBadge status={p.status} label={PROVIDER_LABELS[p.status]} /></TableCell>
            <TableCell className="text-xs text-[var(--cs-text-secondary)]">{p.summary}</TableCell>
            <TableCell className="text-right tabular-nums text-[var(--cs-text-muted)]">{p.latencyMs}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/* ── IocEnrichmentTable (expandable rows) ── */
export function IocEnrichmentTable({ items }: { items: IocEnrichmentResult[] }) {
  const [expanded, setExpanded] = useState<string | null>(null)
  if (!items.length) return null

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-8" />
          <TableHead>IOC</TableHead>
          <TableHead className="w-20">Type</TableHead>
          <TableHead className="w-20 text-right">Threat</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const key = `${item.iocType}-${item.value}`
          const isOpen = expanded === key
          return (
            <Fragment key={key}>
              <TableRow className="cursor-pointer" onClick={() => setExpanded(isOpen ? null : key)}>
                <TableCell>{isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</TableCell>
                <TableCell className="font-mono text-xs break-all">{item.value.length > 64 ? `${item.value.slice(0, 64)}…` : item.value}</TableCell>
                <TableCell className="uppercase text-[10px]">{item.iocType}</TableCell>
                <TableCell className="text-right tabular-nums">{item.threatScore}%</TableCell>
              </TableRow>
              {isOpen && (
                <TableRow>
                  <TableCell colSpan={4} className="bg-[var(--cs-accent-muted)]/30 p-0">
                    <ProviderResultTable providers={item.providers} />
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          )
        })}
      </TableBody>
    </Table>
  )
}

/* ── AnalysisTimeline ── */
export interface TimelineStep {
  label: string
  status: 'complete' | 'active' | 'pending'
  detail?: string
}

export function AnalysisTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="space-y-0">
      {steps.map((step, i) => (
        <li key={i} className="flex gap-3 pb-4 last:pb-0">
          <div className="flex flex-col items-center flex-shrink-0">
            <div className={cn(
              'w-2 h-2 rounded-full mt-1.5',
              step.status === 'complete' ? 'bg-emerald-500' : step.status === 'active' ? 'bg-[var(--cs-accent)]' : 'bg-[var(--cs-border)]',
            )} />
            {i < steps.length - 1 && <div className="w-px flex-1 bg-[var(--cs-border)] mt-1 min-h-[16px]" />}
          </div>
          <div className="min-w-0 pb-1">
            <p className={cn('text-xs font-medium', step.status === 'pending' ? 'text-[var(--cs-text-muted)]' : 'text-[var(--cs-text)]')}>{step.label}</p>
            {step.detail && <p className="text-[11px] text-[var(--cs-text-muted)] mt-0.5">{step.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

/* ── AI Summary placeholder ── */
export function AISummaryPlaceholder({ summary }: { summary: string }) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--cs-border)] bg-[var(--cs-accent-muted)]/20 p-4">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)] mb-2">AI Summary · Mocked</div>
      <p className="text-xs text-[var(--cs-text-secondary)] leading-relaxed">{summary}</p>
    </div>
  )
}

export { EnterpriseModal } from './EnterpriseModal'
export type { EnterpriseModalProps } from './EnterpriseModal'
