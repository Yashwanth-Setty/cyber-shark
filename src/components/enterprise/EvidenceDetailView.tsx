import type { EvidenceItem } from '@/data/investigationWorkspaceData'
import { EVIDENCE_TYPE_CONFIG } from '@/data/investigationWorkspaceData'
import { getSourceModuleLabel } from '@/store/investigation'
import { MitrePills, Recommendations } from '@/components/ui'
import {
  AnalysisSummaryBar,
  AISummaryPlaceholder,
  FindingsSummary,
  type FindingItem,
  MetadataTable,
  IOCResultsTable,
  ProviderResultTable,
  IocEnrichmentTable,
  AnalysisTimeline,
  SectionCard,
  StatusBadge,
  RiskBadge,
} from './index'

function severityFromLevel(level: string): FindingItem['severity'] {
  if (level === 'critical' || level === 'high' || level === 'medium' || level === 'low') return level
  return 'info'
}

export function EvidenceDetailView({ item }: { item: EvidenceItem }) {
  const cfg = EVIDENCE_TYPE_CONFIG[item.type]
  const sourceLabel = getSourceModuleLabel(item.sourceModule)

  const findings: FindingItem[] = [
    { label: 'Summary', severity: severityFromLevel(item.threatLevel), detail: item.summary },
    ...(item.riskExplanation !== item.summary
      ? [{ label: 'Risk Context', severity: 'info' as const, detail: item.riskExplanation }]
      : []),
  ]

  const metadata = [
    { label: 'Source Module', value: sourceLabel },
    { label: 'Type', value: cfg.label },
    { label: 'Status', value: item.status },
    { label: 'Subtitle', value: item.subtitle },
    ...(item.fileSize ? [{ label: 'Size', value: item.fileSize }] : []),
    { label: 'Captured', value: item.timestamp.toLocaleString() },
  ]

  const timelineSteps = item.timeline.map((t) => ({
    label: t.title,
    status: 'complete' as const,
    detail: `${t.time} · ${t.source} — ${t.description}`,
  }))

  return (
    <div className="space-y-4 max-w-full overflow-x-hidden">
      <AnalysisSummaryBar
        target={item.title}
        targetLabel={cfg.label}
        riskScore={item.riskScore}
        threatLevel={item.threatLevel}
        tags={[sourceLabel, item.status]}
      >
        <div className="flex flex-wrap gap-2 pt-1">
          <StatusBadge status={item.status} />
          <RiskBadge level={item.threatLevel} />
        </div>
      </AnalysisSummaryBar>

      <AISummaryPlaceholder summary={item.aiSummary} />

      <SectionCard title="Findings Summary">
        <FindingsSummary findings={findings} />
      </SectionCard>

      <SectionCard title="Metadata">
        <MetadataTable rows={metadata} />
      </SectionCard>

      <SectionCard title="Indicators of Compromise" description={`${item.iocs.length} indicator(s)`}>
        <IOCResultsTable iocs={item.iocs} />
      </SectionCard>

      {(item.providers?.length ?? 0) > 0 && (
        <SectionCard title="Provider Enrichment" description="Threat intelligence provider results">
          <ProviderResultTable providers={item.providers!} />
        </SectionCard>
      )}

      {(item.iocEnrichment?.length ?? 0) > 0 && (
        <SectionCard title="IOC Enrichment" description="Per-indicator provider correlation" collapsible defaultOpen={false}>
          <IocEnrichmentTable items={item.iocEnrichment!} />
        </SectionCard>
      )}

      {item.mitreTechniques.length > 0 && (
        <SectionCard title="MITRE ATT&CK">
          <MitrePills techniques={item.mitreTechniques.map((t) => t.id)} />
        </SectionCard>
      )}

      {item.recommendedActions.length > 0 && (
        <SectionCard title="Recommended Actions">
          <Recommendations items={item.recommendedActions} />
        </SectionCard>
      )}

      {timelineSteps.length > 0 && (
        <SectionCard title="Evidence Timeline">
          <AnalysisTimeline steps={timelineSteps} />
        </SectionCard>
      )}
    </div>
  )
}
