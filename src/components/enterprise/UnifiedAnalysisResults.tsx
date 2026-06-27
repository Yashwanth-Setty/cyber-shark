import type { ReactNode } from 'react'
import type { ThreatLevel } from '@/store'
import type { ProviderResult } from '@/services/intelligence/types'
import type { IocEnrichmentResult } from '@/services/intelligence/iocEnrichment'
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
  type TimelineStep,
  SectionCard,
} from './index'

export interface UnifiedAnalysisData {
  target: string
  targetLabel?: string
  riskScore: number
  threatLevel: ThreatLevel
  durationMs: number
  tags?: string[]
  aiSummary: string
  findings: FindingItem[]
  metadata: { label: string; value: string | number }[]
  iocs: { type: string; value: string; severity: string }[]
  providers?: ProviderResult[]
  iocEnrichment?: IocEnrichmentResult[]
  timeline: TimelineStep[]
  recommendations?: string[]
  mitreTechniques?: string[]
  extraSections?: ReactNode
  onCopyIoc?: (value: string) => void
}

export function UnifiedAnalysisResults({ data }: { data: UnifiedAnalysisData }) {
  const hasProviders = (data.providers?.length ?? 0) > 0
  const hasEnrichment = (data.iocEnrichment?.length ?? 0) > 0
  const hasMitre = (data.mitreTechniques?.length ?? 0) > 0
  const hasRecs = (data.recommendations?.length ?? 0) > 0

  return (
    <div className="space-y-4 max-w-full overflow-x-hidden">
      <AnalysisSummaryBar
        target={data.target}
        targetLabel={data.targetLabel}
        riskScore={data.riskScore}
        threatLevel={data.threatLevel}
        durationMs={data.durationMs}
        tags={data.tags}
      />

      <AISummaryPlaceholder summary={data.aiSummary} />

      {data.findings.length > 0 && (
        <SectionCard title="Findings Summary" description="Key security observations from analysis">
          <FindingsSummary findings={data.findings} />
        </SectionCard>
      )}

      {data.metadata.length > 0 && (
        <SectionCard title="Metadata" description="Artifact properties and context">
          <MetadataTable rows={data.metadata} />
        </SectionCard>
      )}

      {data.extraSections}

      <SectionCard title="Indicators of Compromise" description={`${data.iocs.length} extracted indicator(s)`}>
        <IOCResultsTable iocs={data.iocs} onCopy={data.onCopyIoc} />
      </SectionCard>

      {hasProviders && (
        <SectionCard title="Provider Enrichment" description="Threat intelligence provider results" collapsible defaultOpen>
          <ProviderResultTable providers={data.providers!} />
        </SectionCard>
      )}

      {hasEnrichment && (
        <SectionCard title="IOC Enrichment" description="Per-indicator provider correlation" collapsible defaultOpen={false}>
          <IocEnrichmentTable items={data.iocEnrichment!} />
        </SectionCard>
      )}

      {data.timeline.length > 0 && (
        <SectionCard title="Analysis Timeline" description="Pipeline execution steps">
          <AnalysisTimeline steps={data.timeline} />
        </SectionCard>
      )}

      {(hasMitre || hasRecs) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {hasMitre && (
            <SectionCard title="MITRE ATT&CK" empty={!hasMitre}>
              <MitrePills techniques={data.mitreTechniques!} />
            </SectionCard>
          )}
          {hasRecs && (
            <SectionCard title="Recommendations" empty={!hasRecs}>
              <Recommendations items={data.recommendations!} />
            </SectionCard>
          )}
        </div>
      )}
    </div>
  )
}
