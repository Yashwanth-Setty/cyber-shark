import type { UnifiedAnalysisData } from '@/components/enterprise/UnifiedAnalysisResults'
import type { DocumentIntelligenceReport } from '@/services/intelligence/documentIntelligence'
import type { EmailIntelligenceReport } from '@/services/intelligence/emailIntelligence'
import { authToCheckStatus } from '@/services/intelligence'
import type { UrlIntelligenceReport } from '@/services/intelligence/types'

const LABEL_MAP: Record<string, string> = {
  ssl: 'SSL Certificate',
  domainAge: 'Domain Age',
  whois: 'WHOIS Lookup',
  typosquatting: 'Typosquatting',
  blacklist: 'Blacklist Check',
  virusTotal: 'VirusTotal',
  dns: 'DNS Records',
  redirect: 'Redirect Analysis',
  certificate: 'Certificate Validity',
  geoip: 'GeoIP / ASN',
}

function completedTimeline(steps: string[]) {
  return steps.map((label) => ({ label, status: 'complete' as const }))
}

function mockAiSummary(summary: string, kind: string) {
  return `[Mocked AI Summary] Automated ${kind} analysis identified the following posture: ${summary}`
}

export function documentToDisplay(report: DocumentIntelligenceReport, scanSteps: string[]): UnifiedAnalysisData {
  const metadata = [
    { label: 'Filename', value: report.filename },
    { label: 'Type', value: report.fileType },
    { label: 'Size', value: report.fileSize },
    { label: 'SHA256', value: report.sha256 },
    { label: 'MD5', value: report.md5 },
    { label: 'Malware Family', value: report.malwareFamily },
    ...Object.entries(report.metadata).map(([k, v]) => ({
      label: k.replace(/([A-Z])/g, ' $1').trim(),
      value: String(v),
    })),
  ]

  const findings = [
    ...report.securityFindings.map((f) => ({
      label: f.label,
      severity: f.severity,
      detail: f.detail,
    })),
    ...report.macros.details.map((m) => ({
      label: `Macro: ${m.name}`,
      severity: m.risk as 'critical' | 'high' | 'medium' | 'low',
      detail: m.description,
    })),
    ...report.embeddedURLs.map((u) => ({
      label: 'Embedded URL',
      severity: u.severity as 'critical' | 'high' | 'medium' | 'low',
      detail: `${u.context}: ${u.url}`,
    })),
  ]

  return {
    target: report.filename,
    targetLabel: 'Document',
    riskScore: report.riskScore,
    threatLevel: report.threatLevel,
    durationMs: report.analysisTimeMs,
    tags: report.macros.detected ? ['macro', report.fileType] : [report.fileType],
    aiSummary: mockAiSummary(report.summary, 'document'),
    findings,
    metadata,
    iocs: report.iocs,
    iocEnrichment: report.iocEnrichment,
    timeline: completedTimeline(scanSteps),
    recommendations: report.recommendations,
    mitreTechniques: report.mitreTechniques,
  }
}

export function urlToDisplay(report: UrlIntelligenceReport, scanSteps: string[]): UnifiedAnalysisData {
  const checkEntries = Object.entries(report.checks) as [string, { status: string; detail: string }][]
  const findings = checkEntries
    .filter(([, v]) => v.status !== 'pass')
    .map(([key, val]) => ({
      label: LABEL_MAP[key] || key,
      severity: (val.status === 'fail' ? 'high' : 'medium') as 'high' | 'medium',
      detail: val.detail,
    }))

  const metadata = [
    { label: 'Domain', value: report.domainInfo.domain },
    { label: 'Registrar', value: report.domainInfo.registrar ?? '—' },
    { label: 'Created', value: report.domainInfo.created ?? '—' },
    { label: 'Organization', value: report.domainInfo.organization ?? '—' },
    { label: 'Country', value: report.domainInfo.country ?? '—' },
    { label: 'IP', value: report.domainInfo.ip ?? '—' },
    { label: 'ASN', value: report.domainInfo.asn ?? '—' },
    { label: 'Hosting', value: report.domainInfo.hosting ?? '—' },
    ...report.redirects.map((hop, i) => ({
      label: `Redirect ${i + 1}`,
      value: hop.url + (hop.statusCode ? ` (${hop.statusCode})` : ''),
    })),
    ...report.dnsRecords.map((r) => ({
      label: `DNS ${r.type}`,
      value: r.value,
    })),
  ]

  return {
    target: report.url,
    targetLabel: 'URL',
    riskScore: report.riskScore,
    threatLevel: report.threatLevel,
    durationMs: report.analysisTimeMs,
    tags: [`${report.providers.length} providers`],
    aiSummary: mockAiSummary(report.summary, 'URL'),
    findings,
    metadata,
    iocs: report.iocs,
    providers: report.providers,
    timeline: completedTimeline(scanSteps),
    recommendations: report.recommendations,
    mitreTechniques: report.mitreTechniques,
  }
}

export function emailToDisplay(report: EmailIntelligenceReport, scanSteps: string[]): UnifiedAnalysisData {
  const authFindings = [
    { label: 'SPF', severity: authToCheckStatus(report.headers.spf.result) === 'fail' ? 'high' as const : 'info' as const, detail: report.headers.spf.detail },
    { label: 'DKIM', severity: authToCheckStatus(report.headers.dkim.result) === 'fail' ? 'high' as const : 'info' as const, detail: report.headers.dkim.detail },
    { label: 'DMARC', severity: authToCheckStatus(report.headers.dmarc.result) === 'fail' ? 'high' as const : 'info' as const, detail: report.headers.dmarc.detail },
  ]

  const findings = [
    ...authFindings,
    ...report.becIndicators.map((ind) => ({
      label: 'BEC Indicator',
      severity: 'high' as const,
      detail: ind,
    })),
    ...report.bodyAnalysis.phishingLinks.map((link) => ({
      label: 'Phishing Link',
      severity: 'critical' as const,
      detail: `"${link.text}" → ${link.url}`,
    })),
  ]

  const metadata = [
    { label: 'From', value: report.sender.display },
    { label: 'Sender Address', value: report.sender.actual },
    { label: 'Reputation', value: report.sender.reputation },
    { label: 'First Seen', value: report.sender.firstSeen },
    { label: 'Urgency Score', value: `${report.bodyAnalysis.urgencyScore}%` },
    { label: 'Language Score', value: report.bodyAnalysis.languageScore },
    ...report.headers.receivedChain.map((hop, i) => ({
      label: `Received ${i + 1}`,
      value: hop,
    })),
  ]

  return {
    target: report.subject,
    targetLabel: 'Email',
    riskScore: report.riskScore,
    threatLevel: report.threatLevel,
    durationMs: report.analysisTimeMs,
    tags: report.becIndicators.length ? ['bec', 'phishing'] : ['email'],
    aiSummary: mockAiSummary(report.summary, 'email'),
    findings,
    metadata,
    iocs: report.iocs,
    iocEnrichment: report.iocEnrichment,
    timeline: completedTimeline(scanSteps),
    recommendations: report.recommendations,
    mitreTechniques: report.mitreTechniques,
  }
}
