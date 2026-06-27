import type { EvidenceItem } from '@/data/investigationWorkspaceData'
import type { DocumentIntelligenceReport } from '@/services/intelligence/documentIntelligence'
import type { EmailIntelligenceReport } from '@/services/intelligence/emailIntelligence'
import type { UrlIntelligenceReport } from '@/services/intelligence/types'
import type { Investigation, ThreatLevel } from '@/store'

function mitreFromStrings(techniques: string[]) {
  return techniques.map((id) => ({
    id,
    name: id,
    tactic: 'Enterprise',
  }))
}

function statusFromRisk(score: number): EvidenceItem['status'] {
  if (score >= 70) return 'flagged'
  if (score >= 40) return 'reviewed'
  return 'new'
}

function mockAiSummary(summary: string, type: string) {
  return `[Mocked AI] This ${type} artifact was analyzed using static and enrichment pipelines. ${summary}`
}

function normalizeUrl(url: string) {
  return url.trim().toLowerCase().replace(/^hxxp(s?):/i, 'http$1:')
}

export function documentReportToEvidence(report: DocumentIntelligenceReport): EvidenceItem {
  return {
    id: `ev-doc-${Date.now()}`,
    type: 'document',
    sourceModule: 'document',
    dedupeKey: `document:${report.sha256 || report.filename.toLowerCase()}`,
    title: report.filename,
    subtitle: `${report.fileType} · ${report.fileSize}`,
    riskScore: report.riskScore,
    threatLevel: report.threatLevel,
    status: statusFromRisk(report.riskScore),
    timestamp: new Date(),
    pinned: report.riskScore >= 85,
    summary: report.summary,
    aiSummary: mockAiSummary(report.summary, 'document'),
    riskExplanation: report.securityFindings.map((f) => f.detail).join(' ') || report.summary,
    iocs: report.iocs,
    iocEnrichment: report.iocEnrichment,
    mitreTechniques: mitreFromStrings(report.mitreTechniques),
    recommendedActions: report.recommendations,
    timeline: [
      {
        id: `t-${Date.now()}`,
        time: new Date().toLocaleTimeString(),
        title: 'Document Analysis Complete',
        description: `${report.filename} — risk score ${report.riskScore}`,
        severity: report.threatLevel,
        source: 'Document Analysis',
      },
    ],
    correlatedIds: [],
    fileSize: report.fileSize,
  }
}

export function urlReportToEvidence(report: UrlIntelligenceReport): EvidenceItem {
  return {
    id: `ev-url-${Date.now()}`,
    type: 'url',
    sourceModule: 'url',
    dedupeKey: `url:${normalizeUrl(report.url)}`,
    title: report.url,
    subtitle: report.domain,
    riskScore: report.riskScore,
    threatLevel: report.threatLevel,
    status: statusFromRisk(report.riskScore),
    timestamp: new Date(),
    pinned: report.riskScore >= 85,
    summary: report.summary,
    aiSummary: mockAiSummary(report.summary, 'URL'),
    riskExplanation: report.summary,
    iocs: report.iocs,
    providers: report.providers,
    mitreTechniques: mitreFromStrings(report.mitreTechniques),
    recommendedActions: report.recommendations,
    timeline: [
      {
        id: `t-${Date.now()}`,
        time: new Date().toLocaleTimeString(),
        title: 'URL Intelligence Complete',
        description: `${report.url} — ${report.providers.length} providers queried`,
        severity: report.threatLevel,
        source: 'URL Analysis',
      },
    ],
    correlatedIds: [],
  }
}

export function emailReportToEvidence(report: EmailIntelligenceReport): EvidenceItem {
  return {
    id: `ev-email-${Date.now()}`,
    type: 'email',
    sourceModule: 'email',
    dedupeKey: `email:${report.subject.toLowerCase()}:${report.sender.actual.toLowerCase()}`,
    title: report.subject,
    subtitle: report.sender.actual,
    riskScore: report.riskScore,
    threatLevel: report.threatLevel,
    status: statusFromRisk(report.riskScore),
    timestamp: new Date(),
    pinned: report.riskScore >= 85,
    summary: report.summary,
    aiSummary: mockAiSummary(report.summary, 'email'),
    riskExplanation: report.becIndicators.join('. ') || report.summary,
    iocs: report.iocs,
    iocEnrichment: report.iocEnrichment,
    mitreTechniques: mitreFromStrings(report.mitreTechniques),
    recommendedActions: report.recommendations,
    timeline: [
      {
        id: `t-${Date.now()}`,
        time: new Date().toLocaleTimeString(),
        title: 'Email Analysis Complete',
        description: report.subject,
        severity: report.threatLevel,
        source: 'Email Analysis',
      },
    ],
    correlatedIds: [],
  }
}

export function investigationFromEvidence(ev: EvidenceItem): Omit<Investigation, 'id' | 'timestamp'> {
  return {
    type: ev.type === 'firewall' ? 'log' : ev.type,
    title: ev.title,
    threatLevel: ev.threatLevel,
    riskScore: ev.riskScore,
    summary: ev.summary,
    tags: ev.mitreTechniques.slice(0, 3).map((t) => t.id.toLowerCase()),
  }
}

export function threatLevelLabel(level: ThreatLevel) {
  return level.charAt(0).toUpperCase() + level.slice(1)
}
