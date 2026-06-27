import type { UrlIntelligenceProviderId } from '@/config/urlIntelligenceProviders'
import { INTEGRATION_MAP } from '@/config/integrations'
import type { ProviderResult, UrlIntelligenceReport } from './types'

function extractDomain(url: string): string {
  try {
    const parsed = new URL(url.includes('://') ? url : `https://${url}`)
    return parsed.hostname
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0] ?? url
  }
}

function isSuspiciousUrl(url: string, domain: string): boolean {
  const haystack = `${url} ${domain}`.toLowerCase()
  const patterns = [
    'microsofft', 'paypa1', 'paypaI', 'login-verify', 'secure-auth',
    'update.exe', 'cdn-storage', 'account-suspended', 'wallet-connect',
  ]
  return patterns.some((p) => haystack.includes(p))
    || domain.endsWith('.ru')
    || domain.endsWith('.tk')
    || url.startsWith('http://')
}

function providerName(id: UrlIntelligenceProviderId): string {
  return INTEGRATION_MAP[id]?.name ?? id
}

function buildMaliciousMock(url: string, domain: string): UrlIntelligenceReport {
  return {
    url,
    domain,
    riskScore: 94,
    threatLevel: 'critical',
    summary:
      'Multiple threat intelligence providers flagged this URL. Typosquatting indicators, recent domain registration, and malicious reputation across enrichment feeds suggest active credential harvesting.',
    analysisTimeMs: 2800,
    providers: buildMockProviders(url, domain, true),
    redirects: [
      { url, statusCode: 200, note: 'Initial request' },
      { url: `${url.replace(/\/$/, '')}/collect.php?id=3928`, statusCode: 302, note: 'Post-submit exfiltration endpoint' },
    ],
    domainInfo: {
      domain,
      registrar: 'Namecheap, Inc.',
      created: '2025-06-23',
      expires: '2026-06-23',
      nameservers: ['dns1.registrar-servers.com', 'dns2.registrar-servers.com'],
      organization: 'Privacy Protected',
      country: 'RU',
      ip: '185.220.101.45',
      asn: 'AS49505',
      hosting: 'Selectel LLC — Moscow, RU',
    },
    iocs: [
      { type: 'URL', value: url, severity: 'critical' },
      { type: 'Domain', value: domain, severity: 'critical' },
      { type: 'IP', value: '185.220.101.45', severity: 'critical' },
      { type: 'URL', value: `http://${domain}/collect.php`, severity: 'high' },
    ],
    recommendations: [
      'Block domain and resolved IP at firewall/proxy immediately',
      'Submit URL to Google Safe Browsing and VirusTotal if not already listed',
      'Alert users who may have visited this URL and force credential reset',
      'Hunt SIEM logs for connections to 185.220.101.45',
      'Add extracted IOCs to the active investigation',
    ],
    checks: {
      ssl: { status: 'fail', detail: url.startsWith('http://') ? 'Plain HTTP — no TLS encryption' : 'Certificate chain validation failed' },
      domainAge: { status: 'fail', detail: 'Domain registered within the last 7 days' },
      whois: { status: 'suspicious', detail: 'Privacy-protected WHOIS with offshore registrar' },
      typosquatting: { status: 'fail', detail: 'Homoglyph / doubled-letter brand impersonation detected' },
      blacklist: { status: 'fail', detail: 'Listed on URLhaus and Safe Browsing threat lists' },
      virusTotal: { status: 'fail', detail: '58/94 engines flag as malicious — PhishingKit' },
      dns: { status: 'suspicious', detail: 'A record 185.220.101.45 — abuse history / Tor-adjacent' },
      redirect: { status: 'fail', detail: 'Redirect chain includes credential collection endpoint' },
      certificate: { status: 'fail', detail: 'Self-signed or invalid certificate' },
      geoip: { status: 'suspicious', detail: 'Hosted in high-risk geography (RU)' },
    },
    dnsRecords: [
      { type: 'A', value: '185.220.101.45', ttl: '300' },
      { type: 'NS', value: 'dns1.registrar-servers.com', ttl: '86400' },
      { type: 'MX', value: `mail.${domain}`, ttl: '3600' },
    ],
    mitreTechniques: ['T1566.002', 'T1598.003', 'T1071.001'],
  }
}

function buildCleanMock(url: string, domain: string): UrlIntelligenceReport {
  return {
    url,
    domain,
    riskScore: 4,
    threatLevel: 'clean',
    summary:
      'No significant threat indicators from configured enrichment providers. Domain reputation, redirect behavior, and feed correlation appear benign.',
    analysisTimeMs: 1400,
    providers: buildMockProviders(url, domain, false),
    redirects: [{ url, statusCode: 200, note: 'Direct response — no suspicious redirects' }],
    domainInfo: {
      domain,
      registrar: 'MarkMonitor Inc.',
      created: '1992-04-18',
      organization: 'Legitimate operator',
      country: 'US',
      ip: '140.82.112.4',
      asn: 'AS36459',
      hosting: 'United States — established provider',
    },
    iocs: [],
    recommendations: ['No immediate action required. Continue routine monitoring.'],
    checks: {
      ssl: { status: 'pass', detail: 'Valid TLS certificate chain' },
      domainAge: { status: 'pass', detail: 'Established domain (> 1 year)' },
      whois: { status: 'pass', detail: 'Transparent WHOIS registration' },
      typosquatting: { status: 'pass', detail: 'No typosquatting indicators' },
      blacklist: { status: 'pass', detail: 'Not listed on URLhaus or Safe Browsing' },
      virusTotal: { status: 'pass', detail: '0/94 engines flag as malicious' },
      dns: { status: 'pass', detail: 'Stable DNS records — reputable ASN' },
      redirect: { status: 'pass', detail: 'No suspicious redirect chain' },
      certificate: { status: 'pass', detail: 'Valid publicly trusted certificate' },
      geoip: { status: 'pass', detail: 'Expected hosting geography' },
    },
    dnsRecords: [
      { type: 'A', value: '140.82.112.4', ttl: '60' },
      { type: 'AAAA', value: '2606:50c0:8000::153', ttl: '60' },
    ],
    mitreTechniques: [],
  }
}

function buildMockProviders(url: string, domain: string, malicious: boolean): ProviderResult[] {
  const latency = () => 400 + Math.floor(Math.random() * 300)

  const vt: ProviderResult = {
    providerId: 'virustotal',
    providerName: providerName('virustotal'),
    status: 'mocked',
    summary: malicious ? '58/94 engines report malicious' : '0/94 engines report malicious',
    latencyMs: latency(),
    raw: {
      domain,
      last_analysis_stats: malicious
        ? { malicious: 58, suspicious: 4, harmless: 20, undetected: 12 }
        : { malicious: 0, suspicious: 0, harmless: 90, undetected: 4 },
      _source: 'mock',
    },
  }

  const urlhaus: ProviderResult = {
    providerId: 'urlhaus',
    providerName: providerName('urlhaus'),
    status: 'mocked',
    summary: malicious ? 'URL found in URLhaus database' : 'URL not found in URLhaus',
    latencyMs: latency(),
    raw: malicious
      ? { query_status: 'ok', url_status: 'online', threat: 'malware_download', url }
      : { query_status: 'no_results', url },
  }

  const urlscan: ProviderResult = {
    providerId: 'urlscan',
    providerName: providerName('urlscan'),
    status: 'mocked',
    summary: malicious ? 'Recent scan flagged phishing verdict' : 'No malicious scans found',
    latencyMs: latency(),
    raw: {
      results: malicious
        ? [{ page: { domain }, verdicts: { overall: { malicious: true, categories: ['phishing'] } } }]
        : [],
      _source: 'mock',
    },
  }

  const gsb: ProviderResult = {
    providerId: 'google-safe-browsing',
    providerName: providerName('google-safe-browsing'),
    status: 'mocked',
    summary: malicious ? 'SOCIAL_ENGINEERING threat match' : 'No Safe Browsing threats found',
    latencyMs: latency(),
    raw: malicious
      ? { matches: [{ threatType: 'SOCIAL_ENGINEERING', platformType: 'ANY_PLATFORM' }] }
      : { matches: [] },
  }

  const otx: ProviderResult = {
    providerId: 'alienvault-otx',
    providerName: providerName('alienvault-otx'),
    status: 'mocked',
    summary: malicious ? '12 OTX pulses reference this domain' : 'No OTX pulses for domain',
    latencyMs: latency(),
    raw: malicious
      ? { pulse_info: { count: 12 }, domain, indicator: domain }
      : { pulse_info: { count: 0 }, domain },
  }

  const st: ProviderResult = {
    providerId: 'securitytrails',
    providerName: providerName('securitytrails'),
    status: 'mocked',
    summary: malicious ? 'Recently registered domain — limited history' : 'Long-standing domain history',
    latencyMs: latency(),
    raw: malicious
      ? { domain, created_date: '2025-06-23', subdomains: 3 }
      : { domain, created_date: '1992-04-18', subdomains: 1200 },
  }

  return [vt, urlhaus, urlscan, gsb, otx, st]
}

export function buildMockUrlReport(url: string): UrlIntelligenceReport {
  const domain = extractDomain(url)
  return isSuspiciousUrl(url, domain)
    ? buildMaliciousMock(url, domain)
    : buildCleanMock(url, domain)
}

export function buildMockProviderResult(
  providerId: UrlIntelligenceProviderId,
  url: string,
  malicious: boolean,
): ProviderResult {
  const report = buildMockUrlReport(url)
  return report.providers.find((p) => p.providerId === providerId) ?? {
    providerId,
    providerName: providerName(providerId),
    status: 'mocked',
    summary: 'Simulated provider response',
    latencyMs: 500,
    raw: { url, _source: 'mock' },
  }
}
