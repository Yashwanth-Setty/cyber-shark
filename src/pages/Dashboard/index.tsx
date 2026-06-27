import {
  Briefcase, FolderOpen, AlertTriangle, Activity, ListTodo, FileText,
  Clock, ChevronRight, Globe, Mail, Camera, Shield,
} from 'lucide-react'
import { StartPanel } from '@/components/investigation/StartPanel'
import { useInvestigationStore } from '@/store/investigation'
import { useStore } from '@/store'
import { GlassCard, ThreatBadge } from '@/components/ui'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

function DashboardSection({
  title, icon: Icon, children, action,
}: {
  title: string
  icon: React.ElementType
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <GlassCard hover={false} className="!p-0 overflow-hidden h-full flex flex-col">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-md bg-[var(--cs-accent-muted)]">
            <Icon size={14} className="text-[var(--cs-accent)]" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--cs-text)]">{title}</h3>
        </div>
        {action}
      </div>
      <div className="px-5 pb-5 flex-1">{children}</div>
    </GlassCard>
  )
}

function CaseRow({
  title, subtitle, level, time, onClick,
}: {
  title: string
  subtitle: string
  level: 'critical' | 'high' | 'medium' | 'low'
  time: Date
  onClick?: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-start gap-3 py-3 text-left group transition-colors rounded-lg hover:bg-[var(--cs-accent-muted)] px-2 -mx-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-focus)]"
    >
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-[var(--cs-text)] truncate group-hover:text-[var(--cs-accent)]">{title}</div>
        <div className="text-[11px] text-[var(--cs-text-muted)] mt-0.5 line-clamp-1">{subtitle}</div>
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        <ThreatBadge level={level} size="sm" />
        <span className="text-[10px] text-[var(--cs-text-muted)]">{formatDistanceToNow(time, { addSuffix: true })}</span>
      </div>
    </button>
  )
}

export function Dashboard() {
  const { investigations, notifications, activityFeed, setActivePage, activeInvestigationId, setNewInvestigationModalOpen } = useStore()
  const activeCaseId = useInvestigationStore((s) => s.selectedCaseId)

  const assignedCases = investigations.filter((i) => i.pinned).slice(0, 4)
  const openInvestigations = investigations.filter((i) => ['critical', 'high'].includes(i.threatLevel)).slice(0, 5)
  const criticalAlerts = notifications.filter((n) => n.type === 'threat' || n.type === 'warning').slice(0, 4)
  const workQueue = [...investigations].sort((a, b) => b.riskScore - a.riskScore).slice(0, 5)
  const recentReports = investigations.filter((i) => i.tags?.includes('ransomware') || i.pinned).slice(0, 3)

  const typeIcon = (type: string) => {
    if (type === 'url') return Globe
    if (type === 'email') return Mail
    if (type === 'screenshot') return Camera
    return Shield
  }

  return (
    <div className="p-8 space-y-8 min-h-full max-w-[1600px]">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-[var(--cs-text)]">Analyst Dashboard</h1>
        <p className="text-sm text-[var(--cs-text-secondary)]">
          {assignedCases.length} assigned · {openInvestigations.length} open · {criticalAlerts.filter((a) => !a.read).length} critical alerts
        </p>
      </header>

      <StartPanel onNewInvestigation={() => setNewInvestigationModalOpen(true)} />

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <DashboardSection
          title="Assigned Cases"
          icon={Briefcase}
          action={
            <button
              onClick={() => setNewInvestigationModalOpen(true)}
              className="text-[11px] text-[var(--cs-accent)] hover:underline"
            >
              + New case
            </button>
          }
        >
          <div className="divide-y divide-[var(--cs-border)]">
            {assignedCases.length === 0 ? (
              <p className="text-xs text-[var(--cs-text-muted)] py-4">No assigned cases</p>
            ) : assignedCases.map((inv) => (
              <CaseRow
                key={inv.id}
                title={inv.title}
                subtitle={inv.summary}
                level={inv.threatLevel as 'critical' | 'high' | 'medium' | 'low'}
                time={inv.timestamp}
                onClick={() => setActivePage('investigation')}
              />
            ))}
          </div>
        </DashboardSection>

        <DashboardSection title="Open Investigations" icon={FolderOpen}>
          <div className="divide-y divide-[var(--cs-border)]">
            {openInvestigations.map((inv) => (
              <CaseRow
                key={inv.id}
                title={inv.title}
                subtitle={`Risk ${inv.riskScore}/100`}
                level={inv.threatLevel as 'critical' | 'high' | 'medium' | 'low'}
                time={inv.timestamp}
                onClick={() => setActivePage('investigation')}
              />
            ))}
          </div>
        </DashboardSection>

        <DashboardSection title="Critical Alerts" icon={AlertTriangle}>
          <div className="space-y-3">
            {criticalAlerts.map((alert) => (
              <div
                key={alert.id}
                className={clsx(
                  'p-3 rounded-lg',
                  !alert.read ? 'bg-red-500/8' : 'bg-[var(--cs-accent-muted)]',
                )}
              >
                <div className="flex items-start gap-2">
                  {!alert.read && <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />}
                  <div>
                    <div className="text-xs font-medium text-[var(--cs-text)]">{alert.title}</div>
                    <div className="text-[11px] text-[var(--cs-text-muted)] mt-0.5">{alert.message}</div>
                    <div className="text-[10px] text-[var(--cs-text-muted)] mt-1">{formatDistanceToNow(alert.timestamp, { addSuffix: true })}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </DashboardSection>

        <DashboardSection title="Investigation Activity" icon={Activity}>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {activityFeed.slice(0, 6).map((item) => (
              <div key={item.id} className="flex gap-3">
                <div className={clsx(
                  'w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0',
                  item.severity === 'critical' ? 'bg-red-500' : item.severity === 'high' ? 'bg-orange-500' : 'bg-[var(--cs-accent)]',
                )} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-[var(--cs-text)]">{item.title}</div>
                  <div className="text-[11px] text-[var(--cs-text-muted)]">{item.description}</div>
                </div>
                <span className="text-[10px] text-[var(--cs-text-muted)] flex-shrink-0">
                  {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                </span>
              </div>
            ))}
          </div>
        </DashboardSection>

        <DashboardSection title="Analyst Work Queue" icon={ListTodo}>
          <div className="divide-y divide-[var(--cs-border)]">
            {workQueue.map((inv, i) => (
              <button
                key={inv.id}
                onClick={() => setActivePage('investigation')}
                className="w-full flex items-center gap-3 py-3 text-left hover:bg-[var(--cs-accent-muted)] rounded-lg px-2 -mx-2 transition-colors"
              >
                <span className="text-[10px] font-mono text-[var(--cs-text-muted)] w-4">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-[var(--cs-text)] truncate">{inv.title}</div>
                  <div className="text-[10px] text-[var(--cs-text-muted)]">Priority score {inv.riskScore}</div>
                </div>
                <ChevronRight size={12} className="text-[var(--cs-text-muted)]" />
              </button>
            ))}
          </div>
        </DashboardSection>

        <DashboardSection
          title="Recent AI Reports"
          icon={FileText}
          action={
            <button onClick={() => setActivePage('report')} className="text-[11px] text-[var(--cs-accent)] hover:underline">
              All reports
            </button>
          }
        >
          <div className="space-y-3">
            <button
              onClick={() => setActivePage('report')}
              className="w-full p-3 rounded-lg bg-[var(--cs-accent-muted)] text-left hover:shadow-enterprise transition-shadow"
            >
              <div className="text-xs font-medium text-[var(--cs-text)]">{activeCaseId || activeInvestigationId}</div>
              <div className="text-[11px] text-[var(--cs-text-muted)] mt-0.5">Operation Shadow Invoice — Executive Summary</div>
              <div className="flex items-center gap-1 mt-2 text-[10px] text-[var(--cs-text-muted)]">
                <Clock size={10} /> Generated today
              </div>
            </button>
            {recentReports.map((inv) => {
              const Icon = typeIcon(inv.type)
              return (
                <button
                  key={inv.id}
                  onClick={() => setActivePage('report')}
                  className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-[var(--cs-accent-muted)] text-left transition-colors"
                >
                  <Icon size={14} className="text-[var(--cs-text-muted)]" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-[var(--cs-text)] truncate">{inv.title}</div>
                    <div className="text-[10px] text-[var(--cs-text-muted)]">Analysis report · {formatDistanceToNow(inv.timestamp, { addSuffix: true })}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </DashboardSection>
      </div>
    </div>
  )
}
