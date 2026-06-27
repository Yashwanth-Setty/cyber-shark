import type { UrlIntelligenceProviderId } from '@/config/urlIntelligenceProviders'
import type { ThreatLevel } from '@/store'
import { enrichIoc, type IocEnrichmentResult } from './iocEnrichment'
import {
  analyzeBodyLanguage,
  analyzeEmailAuth,
  detectBecIndicators,
  parseEmail,
  type ParsedEmail,
} from './emailParser'
import { isSuspiciousTarget } from './providerEnrichment'
import type { ProviderResult } from './types'

export interface EmailAuthResults {
  spf: { result: string; detail: string }
  dkim: { result: string; detail: string }
  dmarc: { result: string; detail: string }
  receivedChain: string[]
}

export interface EmailIntelligenceReport {
  subject: string
  riskScore: number
  threatLevel: ThreatLevel
  summary: string
  analysisTimeMs: number
  parsed: ParsedEmail
  sender: {
    display: string
    actual: string
    reputation: string
    firstSeen: string
  }
  headers: EmailAuthResults
  bodyAnalysis: {
    urgencyScore: number
    urgencyIndicators: string[]
    phishingLinks: { text: string; url: string }[]
    attachments: { filename: string; mimeType?: string }[]
    languageScore: string
  }
  becIndicators: string[]
  iocEnrichment: IocEnrichmentResult[]
  iocs: { type: string; value: string; severity: string }[]
  mitreTechniques: string[]
  recommendations: string[]
}

function authToCheckStatus(result: string): 'pass' | 'fail' | 'suspicious' {
  if (result === 'PASS') return 'pass'
  if (result === 'FAIL') return 'fail'
  return 'suspicious'
}

function threatLevelFromScore(score: number): ThreatLevel {
  if (score >= 85) return 'critical'
  if (score >= 70) return 'high'
  if (score >= 45) return 'medium'
  if (score >= 20) return 'low'
  return 'clean'
}

function computeEmailRiskScore(
  parsed: ParsedEmail,
  auth: EmailAuthResults,
  bodyUrgency: number,
  becCount: number,
  iocResults: IocEnrichmentResult[],
): number {
  let score = 0

  if (auth.spf.result === 'FAIL') score += 15
  if (auth.dkim.result === 'FAIL') score += 15
  if (auth.dmarc.result === 'FAIL') score += 15
  score += Math.min(25, bodyUrgency * 0.25)
  score += Math.min(15, becCount * 5)

  const maxIocThreat = Math.max(0, ...iocResults.map((r) => r.threatScore))
  score += maxIocThreat * 0.35

  if (isSuspiciousTarget(parsed.senderAddress) || parsed.links.some((l) => isSuspiciousTarget(l.url))) {
    score += 20
  }

  return Math.min(100, Math.round(score))
}

function buildIocs(parsed: ParsedEmail, iocResults: IocEnrichmentResult[], riskScore: number): EmailIntelligenceReport['iocs'] {
  const severity = riskScore >= 70 ? 'critical' : riskScore >= 45 ? 'high' : 'medium'
  const iocs: EmailIntelligenceReport['iocs'] = []

  const add = (type: string, value: string) => {
    if (!iocs.some((i) => i.value === value)) {
      iocs.push({ type, value, severity })
    }
  }

  add('Email', parsed.senderAddress)
  for (const url of parsed.urls.slice(0, 5)) add('URL', url)
  for (const domain of parsed.domains.slice(0, 5)) add('Domain', domain)
  for (const ip of parsed.ips.slice(0, 3)) add('IP', ip)
  for (const hash of parsed.hashes.slice(0, 2)) add('Hash', hash)

  if (iocResults.some((r) => r.threatScore >= 70)) {
    iocs.forEach((i) => { i.severity = 'critical' })
  }

  return iocs
}

function buildRecommendations(riskScore: number, parsed: ParsedEmail): string[] {
  if (riskScore < 25) return ['No immediate action required. Continue monitoring sender domain.']

  const fromDomain = parsed.senderAddress.split('@')[1] ?? 'sender domain'
  return [
    `Block or quarantine emails from ${fromDomain} at the email gateway`,
    'Alert recipients not to click embedded links or submit credentials',
    'Add extracted IOCs to the active investigation',
    ...parsed.urls.slice(0, 2).map((u) => `Block URL at proxy: ${u}`),
    'Update email filter rules with extracted domains and IPs',
  ]
}

function buildSummary(
  parsed: ParsedEmail,
  riskScore: number,
  auth: EmailAuthResults,
  becIndicators: string[],
): string {
  const subject = parsed.headers.subject ?? 'Untitled email'
  if (riskScore >= 70) {
    return `High-risk email "${subject}" from ${parsed.senderAddress}. Authentication checks indicate ${auth.spf.result}/${auth.dkim.result}/${auth.dmarc.result} (SPF/DKIM/DMARC). ${becIndicators.length} BEC indicator(s) and malicious IOC correlation detected. Immediate triage recommended.`
  }
  if (riskScore >= 40) {
    return `Suspicious email "${subject}" with ${parsed.links.length} embedded link(s) and ${parsed.urls.length} extractable URL(s). Review authentication results and provider enrichment before releasing.`
  }
  return `Email "${subject}" from ${parsed.senderAddress} shows low phishing confidence based on headers, body analysis, and threat feed correlation.`
}

export interface AnalyzeEmailOptions {
  enabledProviders?: Partial<Record<UrlIntelligenceProviderId, boolean>>
}

export async function analyzeEmail(
  rawEmail: string,
  options?: AnalyzeEmailOptions,
): Promise<EmailIntelligenceReport> {
  const started = performance.now()
  const parsed = parseEmail(rawEmail)
  const authRaw = analyzeEmailAuth(parsed)
  const bodyLang = analyzeBodyLanguage(parsed.body)
  const becIndicators = detectBecIndicators(parsed)

  const headers: EmailAuthResults = {
    spf: { result: authRaw.spf.result, detail: authRaw.spf.detail },
    dkim: { result: authRaw.dkim.result, detail: authRaw.dkim.detail },
    dmarc: { result: authRaw.dmarc.result, detail: authRaw.dmarc.detail },
    receivedChain: parsed.headers.received.length
      ? parsed.headers.received
      : ['No Received headers present — simulated hop chain unavailable'],
  }

  const enrichmentTargets: { type: 'url' | 'domain' | 'ip'; value: string }[] = [
    ...parsed.urls.slice(0, 3).map((u) => ({ type: 'url' as const, value: u })),
    ...parsed.domains.filter((d) => !d.includes('company.com')).slice(0, 3).map((d) => ({ type: 'domain' as const, value: d })),
    ...parsed.ips.slice(0, 2).map((ip) => ({ type: 'ip' as const, value: ip })),
  ]

  const iocEnrichment = await Promise.all(
    enrichmentTargets.map(async ({ type, value }) => {
      try {
        return await enrichIoc(type, value, options?.enabledProviders)
      } catch {
        return {
          iocType: type,
          value,
          providers: [] as ProviderResult[],
          threatScore: isSuspiciousTarget(value) ? 75 : 0,
        }
      }
    }),
  )

  const riskScore = computeEmailRiskScore(
    parsed,
    headers,
    bodyLang.urgencyScore,
    becIndicators.length,
    iocEnrichment,
  )

  const threatLevel = threatLevelFromScore(riskScore)

  return {
    subject: parsed.headers.subject ?? 'Untitled Email',
    riskScore,
    threatLevel,
    summary: buildSummary(parsed, riskScore, headers, becIndicators),
    analysisTimeMs: Math.round(performance.now() - started),
    parsed,
    sender: {
      display: parsed.headers.from ?? parsed.senderDisplay,
      actual: parsed.senderAddress,
      reputation: riskScore >= 60 ? 'malicious' : riskScore >= 30 ? 'suspicious' : 'unknown',
      firstSeen: parsed.headers.date?.slice(0, 10) ?? 'Unknown',
    },
    headers,
    bodyAnalysis: {
      urgencyScore: bodyLang.urgencyScore,
      urgencyIndicators: bodyLang.urgencyIndicators,
      phishingLinks: parsed.links,
      attachments: parsed.attachments,
      languageScore: bodyLang.languageScore,
    },
    becIndicators,
    iocEnrichment,
    iocs: buildIocs(parsed, iocEnrichment, riskScore),
    mitreTechniques: riskScore >= 70 ? ['T1566.001', 'T1598.003', 'T1059.003'] : riskScore >= 40 ? ['T1566.001'] : [],
    recommendations: buildRecommendations(riskScore, parsed),
  }
}

export { authToCheckStatus }
