import { buildMockUrlReport } from './mockUrlIntel'
import {
  enrichAllProviders,
  isSuspiciousTarget,
  providerIndicatesThreat,
  type EnrichProvidersOptions,
} from './providerEnrichment'
import type {
  DomainInfo,
  ProviderResult,
  ProviderResultStatus,
  RedirectHop,
  UrlCheck,
  UrlIntelligenceReport,
  UrlIoc,
} from './types'
import type { ThreatLevel } from '@/store'
import type { UrlIntelligenceProviderId } from '@/config/urlIntelligenceProviders'

function extractDomain(url: string): string {
  try {
    const parsed = new URL(url.includes('://') ? url : `https://${url}`)
    return parsed.hostname
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0] ?? url
  }
}

function normalizeUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ''
  return trimmed.includes('://') ? trimmed : `https://${trimmed}`
}

function computeRiskScore(providers: ProviderResult[]): number {
  const weights: Record<UrlIntelligenceProviderId, number> = {
    virustotal: 0.3,
    'google-safe-browsing': 0.25,
    urlhaus: 0.2,
    urlscan: 0.1,
    'alienvault-otx': 0.1,
    securitytrails: 0.05,
  }

  let score = 0
  let weightSum = 0

  for (const p of providers) {
    if (p.status === 'disabled') continue
    const w = weights[p.providerId] ?? 0.1
    score += providerIndicatesThreat(p.providerId, p.raw) * w
    weightSum += w
  }

  if (weightSum === 0) return isSuspiciousTarget('') ? 80 : 5
  return Math.min(100, Math.max(0, Math.round(score / weightSum)))
}

function threatLevelFromScore(score: number): ThreatLevel {
  if (score >= 85) return 'critical'
  if (score >= 70) return 'high'
  if (score >= 45) return 'medium'
  if (score >= 20) return 'low'
  return 'clean'
}

function mergeDomainInfo(domain: string, providers: ProviderResult[]): DomainInfo {
  const mock = buildMockUrlReport(`https://${domain}`)
  const st = providers.find((p) => p.providerId === 'securitytrails')
  const vt = providers.find((p) => p.providerId === 'virustotal')

  const stRaw = st?.raw ?? {}
  const vtAttrs = ((vt?.raw.data as Record<string, unknown>)?.attributes ?? vt?.raw ?? {}) as Record<string, unknown>

  return {
    domain,
    registrar: String(stRaw.registrar ?? mock.domainInfo.registrar ?? '—'),
    created: String(stRaw.created_date ?? mock.domainInfo.created ?? '—'),
    expires: String(stRaw.expires_date ?? mock.domainInfo.expires ?? '—'),
    nameservers: (stRaw.nameservers as string[] | undefined) ?? mock.domainInfo.nameservers,
    organization: String(stRaw.organization ?? mock.domainInfo.organization ?? '—'),
    country: String(vtAttrs.country ?? mock.domainInfo.country ?? '—'),
    ip: String((vtAttrs.last_dns_records as unknown[])?.[0] ?? mock.domainInfo.ip ?? '—'),
    asn: String(mock.domainInfo.asn ?? '—'),
    hosting: mock.domainInfo.hosting,
  }
}

function buildChecks(providers: ProviderResult[], url: string): Record<string, UrlCheck> {
  const mock = buildMockUrlReport(url)
  const checks = { ...mock.checks }

  const vt = providers.find((p) => p.providerId === 'virustotal')
  if (vt?.status === 'success' || vt?.status === 'mocked') {
    checks.virusTotal = {
      status: vt.summary.includes('0/') || vt.summary.includes('0 malicious') ? 'pass' : 'fail',
      detail: vt.summary,
    }
  }

  const urlhaus = providers.find((p) => p.providerId === 'urlhaus')
  if (urlhaus) {
    checks.blacklist = {
      status: urlhaus.summary.includes('not found') ? 'pass' : 'fail',
      detail: urlhaus.summary,
    }
  }

  const gsb = providers.find((p) => p.providerId === 'google-safe-browsing')
  if (gsb && !gsb.summary.includes('No Safe Browsing')) {
    checks.blacklist = { status: 'fail', detail: gsb.summary }
  }

  return checks
}

function buildIocs(url: string, domain: string, providers: ProviderResult[]): UrlIoc[] {
  const iocs: UrlIoc[] = [
    { type: 'URL', value: url, severity: 'medium' },
    { type: 'Domain', value: domain, severity: 'medium' },
  ]
  const malicious = providers.some((p) => providerIndicatesThreat(p.providerId, p.raw) >= 70)

  if (malicious) {
    iocs.forEach((ioc) => { ioc.severity = 'critical' })
    const mock = buildMockUrlReport(url)
    for (const extra of mock.iocs) {
      if (!iocs.some((i) => i.value === extra.value)) iocs.push(extra)
    }
  }

  return iocs
}

function buildRedirects(url: string, providers: ProviderResult[]): RedirectHop[] {
  const mock = buildMockUrlReport(url)
  const urlscan = providers.find((p) => p.providerId === 'urlscan')
  const results = urlscan?.raw.results as Record<string, unknown>[] | undefined
  if (results?.length) {
    const hops: RedirectHop[] = [{ url, statusCode: 200, note: 'Submitted URL' }]
    for (const r of results.slice(0, 3)) {
      const page = r.page as Record<string, unknown> | undefined
      if (page?.url) hops.push({ url: String(page.url), note: 'URLScan observed URL' })
    }
    return hops
  }
  return mock.redirects
}

function buildRecommendations(score: number, providers: ProviderResult[]): string[] {
  if (score < 20) return ['No immediate action required. Continue routine monitoring.']

  const recs = [
    'Block URL and extracted IOCs at perimeter controls',
    'Add findings to the active investigation case',
  ]

  if (providers.some((p) => p.providerId === 'virustotal' && p.status !== 'disabled')) {
    recs.push('Review VirusTotal detection details and submit if unreported')
  }
  if (providers.some((p) => p.providerId === 'urlhaus' && p.summary.includes('Listed'))) {
    recs.push('Confirm URLhaus listing and hunt for related payload delivery')
  }
  recs.push('Alert stakeholders if credential submission may have occurred')
  return recs
}

function buildSummary(url: string, score: number, providers: ProviderResult[]): string {
  const flagged = providers.filter((p) => providerIndicatesThreat(p.providerId, p.raw) >= 45)
  if (score >= 70) {
    return `High-confidence malicious URL. ${flagged.length} provider(s) returned actionable threat signals for ${extractDomain(url)}. Immediate containment recommended.`
  }
  if (score >= 30) {
    return `Suspicious URL with mixed signals from ${providers.length} enrichment provider(s). Manual analyst review recommended.`
  }
  return `Low risk URL based on ${providers.filter((p) => p.status !== 'disabled').length} enabled provider(s). No critical threat correlation detected.`
}

export interface AnalyzeUrlOptions extends EnrichProvidersOptions {}

export async function analyzeUrl(
  inputUrl: string,
  options?: AnalyzeUrlOptions,
): Promise<UrlIntelligenceReport> {
  const started = performance.now()
  const url = normalizeUrl(inputUrl)
  const domain = extractDomain(url)

  if (!url) {
    throw new Error('URL is required')
  }

  const providerResults = await enrichAllProviders(url, options)
  const riskScore = computeRiskScore(providerResults)
  const threatLevel = threatLevelFromScore(riskScore)

  return {
    url,
    domain,
    riskScore,
    threatLevel,
    summary: buildSummary(url, riskScore, providerResults),
    analysisTimeMs: Math.round(performance.now() - started),
    providers: providerResults,
    redirects: buildRedirects(url, providerResults),
    domainInfo: mergeDomainInfo(domain, providerResults),
    iocs: buildIocs(url, domain, providerResults),
    recommendations: buildRecommendations(riskScore, providerResults),
    checks: buildChecks(providerResults, url),
    dnsRecords: buildMockUrlReport(url).dnsRecords,
    mitreTechniques: riskScore >= 70 ? ['T1566.002', 'T1598.003', 'T1071.001'] : [],
  }
}

export type { ProviderResultStatus, ProviderResult, UrlIntelligenceReport }
