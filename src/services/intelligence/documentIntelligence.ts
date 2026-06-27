import type { UrlIntelligenceProviderId } from '@/config/urlIntelligenceProviders'
import type { ThreatLevel } from '@/store'
import type { ParsedDocument } from '@/services/parsers/documentParser'
import { parseDocument, parseDemoDocument } from '@/services/parsers/documentParser'
import { enrichIoc, type IocEnrichmentResult } from './iocEnrichment'
import { isSuspiciousTarget } from './providerEnrichment'

export interface DocumentSecurityFinding {
  label: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  detail: string
}

export interface DocumentIntelligenceReport {
  riskScore: number
  threatLevel: ThreatLevel
  summary: string
  analysisTimeMs: number
  filename: string
  fileType: string
  fileSize: string
  sha256: string
  md5: string
  malwareFamily: string
  metadata: Record<string, string | number>
  macros: {
    detected: boolean
    count: number
    details: ParsedDocument['macroIndicators']
  }
  embeddedURLs: ParsedDocument['embeddedURLs']
  suspiciousKeywords: string[]
  securityFindings: DocumentSecurityFinding[]
  iocEnrichment: IocEnrichmentResult[]
  iocs: { type: string; value: string; severity: string }[]
  mitreTechniques: string[]
  recommendations: string[]
  parsed: ParsedDocument
  parseError?: string
}

function threatLevelFromScore(score: number): ThreatLevel {
  if (score >= 85) return 'critical'
  if (score >= 70) return 'high'
  if (score >= 45) return 'medium'
  if (score >= 20) return 'low'
  return 'clean'
}

function buildSecurityFindings(parsed: ParsedDocument): DocumentSecurityFinding[] {
  const findings: DocumentSecurityFinding[] = []

  if (parsed.macroIndicators.length) {
    findings.push({
      label: 'VBA Macro Detection',
      severity: 'critical',
      detail: `${parsed.macroIndicators.length} macro indicator(s) found — static pattern match only, not executed`,
    })
  }
  if (parsed.powershellIndicators.length) {
    findings.push({
      label: 'PowerShell Patterns',
      severity: 'critical',
      detail: parsed.powershellIndicators.join(', '),
    })
  }
  if (parsed.javascriptIndicators.length) {
    findings.push({
      label: 'JavaScript Indicators',
      severity: 'high',
      detail: parsed.javascriptIndicators.join(', '),
    })
  }
  if (parsed.encodedPayloadIndicators.length) {
    findings.push({
      label: 'Encoded Payload Indicators',
      severity: 'high',
      detail: parsed.encodedPayloadIndicators.join('; '),
    })
  }
  if (parsed.embeddedURLs.length) {
    findings.push({
      label: 'Embedded URLs',
      severity: parsed.embeddedURLs.some((u) => u.severity === 'critical') ? 'critical' : 'medium',
      detail: `${parsed.embeddedURLs.length} URL(s) extracted via static scan`,
    })
  }

  return findings
}

function computeDocumentRiskScore(
  parsed: ParsedDocument,
  iocResults: IocEnrichmentResult[],
): number {
  let score = 0

  score += Math.min(30, parsed.macroIndicators.length * 12)
  score += Math.min(20, parsed.powershellIndicators.length * 8)
  score += Math.min(10, parsed.javascriptIndicators.length * 5)
  score += Math.min(10, parsed.encodedPayloadIndicators.length * 5)
  score += Math.min(15, parsed.suspiciousKeywords.length * 2)

  const maxIoc = Math.max(0, ...iocResults.map((r) => r.threatScore))
  score += maxIoc * 0.4

  if (parsed.isDemoSuspicious || isSuspiciousTarget(parsed.fileName)) score += 15

  return Math.min(100, Math.round(score))
}

function inferMalwareFamily(parsed: ParsedDocument, score: number): string {
  if (score < 45) return 'No classification'
  if (parsed.powershellIndicators.some((p) => /DownloadString|IEX/i.test(p))) {
    return 'Emotet / QBot dropper variant'
  }
  if (parsed.macroIndicators.length) return 'Office macro dropper'
  return 'Suspicious document — undetermined family'
}

function buildIocs(parsed: ParsedDocument, riskScore: number): DocumentIntelligenceReport['iocs'] {
  const severity = riskScore >= 70 ? 'critical' : riskScore >= 45 ? 'high' : 'medium'
  const iocs: DocumentIntelligenceReport['iocs'] = []

  const add = (type: string, value: string) => {
    if (value && !iocs.some((i) => i.value === value)) {
      iocs.push({ type, value, severity })
    }
  }

  add('Hash (SHA256)', parsed.sha256)
  for (const url of parsed.urls.slice(0, 5)) add('URL', url)
  for (const domain of parsed.domains.slice(0, 5)) add('Domain', domain)
  for (const ip of parsed.ips.slice(0, 3)) add('IP', ip)

  return iocs
}

function buildRecommendations(parsed: ParsedDocument, score: number): string[] {
  if (score < 25) return ['Document appears low risk based on static analysis. Continue standard monitoring.']

  return [
    'Do NOT open this document with macros enabled',
    'Quarantine file and prevent distribution',
    'Block extracted URLs and IPs at perimeter controls',
    'Add IOCs to the active investigation',
    'Scan endpoints that may have opened this file',
    ...(parsed.macroIndicators.length ? ['Disable macro execution via Group Policy immediately'] : []),
  ]
}

function buildSummary(parsed: ParsedDocument, score: number, malwareFamily: string): string {
  if (parsed.parseError) return parsed.parseError
  if (score >= 70) {
    return `High-risk ${parsed.fileType.toLowerCase()} "${parsed.fileName}" contains ${parsed.macroIndicators.length} macro indicator(s), ${parsed.embeddedURLs.length} embedded URL(s), and threat feed correlation. Static analysis suggests ${malwareFamily}. Immediate quarantine recommended — no macros were executed during analysis.`
  }
  if (score >= 40) {
    return `Suspicious document "${parsed.fileName}" with ${parsed.suspiciousKeywords.length} suspicious keyword(s) and ${parsed.urls.length} extracted URL(s). Manual review recommended before opening.`
  }
  return `Document "${parsed.fileName}" shows low static risk indicators. ${parsed.urls.length} URL(s) and ${parsed.domains.length} domain(s) extracted for enrichment.`
}

async function enrichDocumentIocs(
  parsed: ParsedDocument,
  enabledProviders?: Partial<Record<UrlIntelligenceProviderId, boolean>>,
): Promise<IocEnrichmentResult[]> {
  const targets: { type: 'url' | 'domain' | 'ip' | 'hash'; value: string }[] = [
    ...parsed.urls.slice(0, 3).map((u) => ({ type: 'url' as const, value: u })),
    ...parsed.domains.slice(0, 2).map((d) => ({ type: 'domain' as const, value: d })),
    ...parsed.ips.slice(0, 2).map((ip) => ({ type: 'ip' as const, value: ip })),
  ]

  if (parsed.sha256) {
    targets.push({ type: 'hash', value: parsed.sha256 })
  }

  const results = await Promise.all(
    targets.map(async ({ type, value }) => {
      try {
        return await enrichIoc(type, value, enabledProviders)
      } catch {
        return {
          iocType: type,
          value,
          providers: [],
          threatScore: isSuspiciousTarget(value) ? 70 : 0,
        } satisfies IocEnrichmentResult
      }
    }),
  )

  return results
}

export interface AnalyzeDocumentOptions {
  enabledProviders?: Partial<Record<UrlIntelligenceProviderId, boolean>>
}

export async function analyzeDocumentFile(
  file: File,
  options?: AnalyzeDocumentOptions,
): Promise<DocumentIntelligenceReport> {
  const started = performance.now()
  const parsed = await parseDocument(file)

  if (parsed.parseError) {
    return {
      riskScore: 0,
      threatLevel: 'clean',
      summary: parsed.parseError,
      analysisTimeMs: Math.round(performance.now() - started),
      filename: parsed.fileName,
      fileType: parsed.fileType,
      fileSize: parsed.sizeLabel,
      sha256: parsed.sha256,
      md5: parsed.md5,
      malwareFamily: 'N/A',
      metadata: parsed.metadata,
      macros: { detected: false, count: 0, details: [] },
      embeddedURLs: [],
      suspiciousKeywords: [],
      securityFindings: [],
      iocEnrichment: [],
      iocs: [],
      mitreTechniques: [],
      recommendations: ['Use a supported file type: PDF, DOCX, XLSX, PPTX, TXT'],
      parsed,
      parseError: parsed.parseError,
    }
  }

  const iocEnrichment = await enrichDocumentIocs(parsed, options?.enabledProviders)
  const riskScore = computeDocumentRiskScore(parsed, iocEnrichment)
  const threatLevel = threatLevelFromScore(riskScore)
  const malwareFamily = inferMalwareFamily(parsed, riskScore)

  return {
    riskScore,
    threatLevel,
    summary: buildSummary(parsed, riskScore, malwareFamily),
    analysisTimeMs: Math.round(performance.now() - started),
    filename: parsed.fileName,
    fileType: parsed.fileType,
    fileSize: parsed.sizeLabel,
    sha256: parsed.sha256,
    md5: parsed.md5,
    malwareFamily,
    metadata: parsed.metadata,
    macros: {
      detected: parsed.macroIndicators.length > 0,
      count: parsed.macroIndicators.length,
      details: parsed.macroIndicators,
    },
    embeddedURLs: parsed.embeddedURLs,
    suspiciousKeywords: parsed.suspiciousKeywords,
    securityFindings: buildSecurityFindings(parsed),
    iocEnrichment,
    iocs: buildIocs(parsed, riskScore),
    mitreTechniques: riskScore >= 70
      ? ['T1566.001', 'T1059.001', 'T1059.003', 'T1055', 'T1486']
      : riskScore >= 40 ? ['T1566.001', 'T1059.001'] : [],
    recommendations: buildRecommendations(parsed, riskScore),
    parsed,
  }
}

export async function analyzeDemoDocument(
  fileName: string,
  options?: AnalyzeDocumentOptions,
): Promise<DocumentIntelligenceReport> {
  const started = performance.now()
  const parsed = await parseDemoDocument(fileName)

  if (parsed.parseError) {
    return {
      riskScore: 0,
      threatLevel: 'clean',
      summary: parsed.parseError,
      analysisTimeMs: Math.round(performance.now() - started),
      filename: parsed.fileName,
      fileType: parsed.fileType,
      fileSize: parsed.sizeLabel,
      sha256: parsed.sha256,
      md5: parsed.md5,
      malwareFamily: 'N/A',
      metadata: parsed.metadata,
      macros: { detected: false, count: 0, details: [] },
      embeddedURLs: [],
      suspiciousKeywords: [],
      securityFindings: [],
      iocEnrichment: [],
      iocs: [],
      mitreTechniques: [],
      recommendations: ['Use a supported file type: PDF, DOCX, XLSX, PPTX, TXT'],
      parsed,
      parseError: parsed.parseError,
    }
  }

  const iocEnrichment = await enrichDocumentIocs(parsed, options?.enabledProviders)
  const riskScore = computeDocumentRiskScore(parsed, iocEnrichment)
  const threatLevel = threatLevelFromScore(riskScore)
  const malwareFamily = inferMalwareFamily(parsed, riskScore)

  return {
    riskScore,
    threatLevel,
    summary: buildSummary(parsed, riskScore, malwareFamily),
    analysisTimeMs: Math.round(performance.now() - started),
    filename: parsed.fileName,
    fileType: parsed.fileType,
    fileSize: parsed.sizeLabel,
    sha256: parsed.sha256,
    md5: parsed.md5,
    malwareFamily,
    metadata: parsed.metadata,
    macros: {
      detected: parsed.macroIndicators.length > 0,
      count: parsed.macroIndicators.length,
      details: parsed.macroIndicators,
    },
    embeddedURLs: parsed.embeddedURLs,
    suspiciousKeywords: parsed.suspiciousKeywords,
    securityFindings: buildSecurityFindings(parsed),
    iocEnrichment,
    iocs: buildIocs(parsed, riskScore),
    mitreTechniques: riskScore >= 70
      ? ['T1566.001', 'T1059.001', 'T1059.003', 'T1055', 'T1486']
      : riskScore >= 40 ? ['T1566.001', 'T1059.001'] : [],
    recommendations: buildRecommendations(parsed, riskScore),
    parsed,
  }
}
