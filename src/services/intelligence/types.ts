import type { ThreatLevel } from '@/store'
import type { UrlIntelligenceProviderId } from '@/config/urlIntelligenceProviders'

export type ProviderResultStatus =
  | 'success'
  | 'missing-key'
  | 'disabled'
  | 'error'
  | 'mocked'

export interface ProviderResult {
  providerId: UrlIntelligenceProviderId
  providerName: string
  status: ProviderResultStatus
  summary: string
  raw: Record<string, unknown>
  error?: string
  latencyMs: number
}

export interface RedirectHop {
  url: string
  statusCode?: number
  note?: string
}

export interface DomainInfo {
  domain: string
  registrar?: string
  created?: string
  expires?: string
  nameservers?: string[]
  organization?: string
  country?: string
  ip?: string
  asn?: string
  hosting?: string
}

export interface UrlIoc {
  type: string
  value: string
  severity: string
}

export interface UrlCheck {
  status: 'pass' | 'fail' | 'suspicious'
  detail: string
}

export interface UrlIntelligenceReport {
  url: string
  domain: string
  riskScore: number
  threatLevel: ThreatLevel
  summary: string
  analysisTimeMs: number
  providers: ProviderResult[]
  redirects: RedirectHop[]
  domainInfo: DomainInfo
  iocs: UrlIoc[]
  recommendations: string[]
  checks: Record<string, UrlCheck>
  dnsRecords: { type: string; value: string; ttl?: string }[]
  mitreTechniques: string[]
}
