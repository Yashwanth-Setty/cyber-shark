import { formatDistanceToNow } from 'date-fns'
import { Sparkles, Shield, Target, ListChecks, Bot } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Button } from '@/components/ui/shadcn'
import { ExportButton, MitreHeatmap } from '@/components/ui'
import { ThreatCorrelationSection } from '../components/ThreatCorrelationSection'
import { StructuredIncidentBrief } from '../components/InvestigationHeader'
import { EvidenceDetailView } from '@/components/enterprise/EvidenceDetailView'
import { IOCResultsTable, RiskBadge, StatusBadge } from '@/components/enterprise'
import { StartPanel } from '@/components/investigation/StartPanel'
import { EmptyState } from '@/components/enterprise'
import { FolderOpen } from 'lucide-react'
import { getSourceModuleLabel } from '@/store/investigation'
import { INCIDENT_BRIEF_SECTIONS, EVIDENCE_TYPE_CONFIG, type EvidenceItem, type WorkspaceCase, type TimelineEvent } from '@/data/investigationWorkspaceData'
import { MITRE_TECHNIQUES } from '@/data/mockData'
import type { WorkspaceTab } from './useInvestigationState'

interface WorkspaceViewsProps {
  activeTab: WorkspaceTab
  caseData: WorkspaceCase
  evidence: EvidenceItem[]
  selected?: EvidenceItem
  selectedId: string
  setSelectedId: (id: string) => void
  setActiveTab: (tab: WorkspaceTab) => void
  allIocs: { type: string; value: string; severity: string }[]
  allMitre: { id: string; name: string; tactic: string }[]
  allTimeline: Array<TimelineEvent & { evidenceTitle?: string }>
  confidence: number
  exportReport: () => void
  setActivePage: (page: string) => void
  notes: string[]
  onOpenCopilot: () => void
  onNewInvestigation: () => void
}

function MetricTile({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="col-span-6 sm:col-span-4 lg:col-span-2">
      <CardContent className="p-4 pt-4">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)]">{label}</div>
        <div className="text-lg font-bold text-[var(--cs-text)] mt-1 tabular-nums">{value}</div>
      </CardContent>
    </Card>
  )
}

export function WorkspaceViews({
  activeTab, caseData, evidence, selected, selectedId,
  setSelectedId, setActiveTab, allIocs, allMitre, allTimeline,
  confidence, exportReport, setActivePage, onOpenCopilot, onNewInvestigation,
}: WorkspaceViewsProps) {
  switch (activeTab) {
    case 'overview':
      return (
        <div className="col-span-12 space-y-8">
          <StartPanel onNewInvestigation={onNewInvestigation} compact />

          {!evidence.length && (
            <EmptyState
              icon={FolderOpen}
              title="No evidence in this investigation"
              description="Run URL, Email, or Document analysis and click Add to Investigation to populate this case."
              action={
                <div className="flex flex-wrap gap-2 justify-center">
                  <Button size="sm" variant="secondary" onClick={() => setActivePage('url')}>Analyze URL</Button>
                  <Button size="sm" variant="secondary" onClick={() => setActivePage('email')}>Analyze Email</Button>
                  <Button size="sm" variant="secondary" onClick={() => setActivePage('document')}>Upload Document</Button>
                </div>
              }
            />
          )}

          {selected && (
          <>
          <div className="grid grid-cols-12 gap-4">
            <MetricTile label="Threat Score" value={caseData.overallRiskScore} />
            <MetricTile label="Evidence" value={evidence.length} />
            <MetricTile label="IOCs" value={allIocs.length} />
            <MetricTile label="MITRE" value={allMitre.length} />
            <MetricTile label="Confidence" value={`${confidence}%`} />
            <MetricTile label="Timeline Events" value={allTimeline.length} />
          </div>

          {/* Contextual cards — replaces permanent AI panel */}
          <div className="grid grid-cols-12 gap-4">
            <Card className="col-span-12 md:col-span-6 lg:col-span-3">
              <CardContent className="p-4 pt-4">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)] mb-2">
                  <Shield size={11} /> Risk
                </div>
                <p className="text-xs text-[var(--cs-text-secondary)] leading-relaxed line-clamp-4">{selected.riskExplanation}</p>
              </CardContent>
            </Card>
            <Card className="col-span-12 md:col-span-6 lg:col-span-3">
              <CardContent className="p-4 pt-4">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)] mb-2">
                  <Target size={11} /> IOCs ({selected.iocs.length})
                </div>
                {selected.iocs.slice(0, 3).map((ioc) => (
                  <div key={ioc.value} className="text-[10px] font-mono text-[var(--cs-text-secondary)] truncate">{ioc.value}</div>
                ))}
              </CardContent>
            </Card>
            <Card className="col-span-12 md:col-span-6 lg:col-span-3">
              <CardContent className="p-4 pt-4">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)] mb-2">
                  <ListChecks size={11} /> MITRE
                </div>
                {selected.mitreTechniques.slice(0, 3).map((t) => (
                  <div key={t.id} className="text-[10px] text-[var(--cs-text-secondary)]">
                    <span className="font-mono text-[var(--cs-accent)]">{t.id}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="col-span-12 md:col-span-6 lg:col-span-3">
              <CardContent className="p-4 pt-4 flex flex-col h-full">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--cs-text-muted)] mb-2">
                  <Bot size={11} /> AI Copilot
                </div>
                <p className="text-xs text-[var(--cs-text-secondary)] flex-1">Full analysis, chat, and recommendations in the drawer.</p>
                <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={onOpenCopilot}>
                  Open Copilot
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-[var(--cs-accent)]" />
                <CardTitle>Investigation Brief</CardTitle>
              </div>
              <CardDescription>Structured AI analysis — scannable in seconds</CardDescription>
            </CardHeader>
            <CardContent>
              <StructuredIncidentBrief sections={INCIDENT_BRIEF_SECTIONS} />
            </CardContent>
          </Card>

          <ThreatCorrelationSection
            selectedId={selectedId}
            onSelectEvidence={setSelectedId}
            iocCount={allIocs.length}
            timeline={allTimeline}
            compact
            onViewFullTimeline={() => setActiveTab('timeline')}
          />

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 flex-wrap">
                <Shield size={14} className="text-[var(--cs-accent)]" />
                <CardTitle className="truncate">{selected.title}</CardTitle>
                <RiskBadge level={selected.threatLevel} />
                <StatusBadge status={selected.status} />
              </div>
            </CardHeader>
            <CardContent>
              <EvidenceDetailView item={selected} />
            </CardContent>
          </Card>
          </>
          )}
        </div>
      )

    case 'evidence':
      return (
        <div className="col-span-12 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Evidence Inventory</CardTitle>
              <CardDescription>{evidence.length} artifacts — select to view unified analysis details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {evidence.map((item) => {
                const cfg = EVIDENCE_TYPE_CONFIG[item.type]
                const active = item.id === selectedId
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left rounded-lg p-3 transition-colors ${active ? 'bg-[var(--cs-accent-muted)]/50 ring-1 ring-[var(--cs-accent)]/30' : 'bg-[var(--cs-surface)] hover:bg-[var(--cs-accent-muted)]/30'}`}
                  >
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--cs-text)] truncate">{item.title}</div>
                        <div className="text-[10px] text-[var(--cs-text-muted)] mt-0.5">
                          {item.sourceModule ? getSourceModuleLabel(item.sourceModule) : cfg.label}
                          {' · '}
                          {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <RiskBadge level={item.threatLevel} />
                        <StatusBadge status={item.status} />
                        <span className="text-[10px] tabular-nums text-[var(--cs-text-muted)]">{item.riskScore}</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Evidence Detail</CardTitle>
              <CardDescription>{selected?.title ?? 'Select evidence'}</CardDescription>
            </CardHeader>
            <CardContent>
              {selected ? (
                <EvidenceDetailView item={selected} />
              ) : (
                <EmptyState
                  icon={FolderOpen}
                  title="No evidence selected"
                  description="Add evidence from URL, Email, or Document analysis."
                />
              )}
            </CardContent>
          </Card>
        </div>
      )

    case 'timeline':
      return (
        <div className="col-span-12">
          <ThreatCorrelationSection
            selectedId={selectedId}
            onSelectEvidence={setSelectedId}
            iocCount={allIocs.length}
            timeline={allTimeline}
            showGraph={false}
            showRadar={false}
            showHeader={false}
          />
        </div>
      )

    case 'iocs':
      return (
        <div className="col-span-12">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Indicators of Compromise</CardTitle>
                <CardDescription>{allIocs.length} unique indicators across all evidence</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <IOCResultsTable iocs={allIocs} />
            </CardContent>
          </Card>
        </div>
      )

    case 'mitre':
      return (
        <div className="col-span-12 space-y-6">
          <MitreHeatmap techniques={MITRE_TECHNIQUES} />
          <Card>
            <CardHeader>
              <CardTitle>Mapped Techniques ({allMitre.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {allMitre.map((t) => (
                  <Badge key={t.id} variant="secondary" className="font-mono">{t.id} · {t.name}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )

    case 'report':
      return (
        <div className="col-span-12">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Report Preview</CardTitle>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setActivePage('report')}>Full Report</Button>
                <ExportButton label="Download" onClick={exportReport} />
              </div>
            </CardHeader>
            <CardContent>
              <pre className="text-xs font-mono text-[var(--cs-text-secondary)] leading-relaxed whitespace-pre-wrap bg-[var(--cs-surface)] rounded-lg p-5">
                {`CASE: ${caseData.caseId}\nTITLE: ${caseData.title}\nRISK: ${caseData.overallRiskScore}/100\nEVIDENCE: ${evidence.length} items\n\n${caseData.incidentSummary.slice(0, 400)}…`}
              </pre>
            </CardContent>
          </Card>
        </div>
      )

    default:
      return null
  }
}
