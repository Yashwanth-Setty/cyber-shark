import { INTEGRATION_MAP } from '@/config/integrations'
import {
  URL_INTELLIGENCE_PROVIDER_IDS,
  type UrlIntelligenceProviderId,
} from '@/config/urlIntelligenceProviders'
import { integrationManager } from '@/services/integrations'
import { buildMockProviderResult } from './mockUrlIntel'
import type { ProviderResult } from './types'

function extractDomain(url: string): string {
  try {
    const parsed = new URL(url.includes('://') ? url : `https://${url}`)
    return parsed.hostname
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0] ?? url
  }
}

function providerRequiresKey(id: UrlIntelligenceProviderId): boolean {
  return INTEGRATION_MAP[id]?.category === 'api-key'
}

function canUseElectronBridge(): boolean {
  return Boolean(window.electronAPI?.integrations?.queryProvider)
}

async function fetchLiveProvider(
  providerId: UrlIntelligenceProviderId,
  url: string,
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  if (!canUseElectronBridge()) {
    return { ok: false, error: 'Electron bridge unavailable' }
  }
  return window.electronAPI!.integrations!.queryProvider(providerId, url)
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return { value }
}

export function isSuspiciousTarget(target: string): boolean {
  const domain = extractDomain(target)
  const haystack = `${target} ${domain}`.toLowerCase()
  return ['microsofft', 'paypa1', 'update.exe', 'cdn-storage', 'verify.com', 'protonmail.com'].some((p) => haystack.includes(p))
    || target.startsWith('http://')
    || /\b\d{1,3}(?:\.\d{1,3}){3}\b/.test(target)
}

function summarizeProvider(
  providerId: UrlIntelligenceProviderId,
  raw: Record<string, unknown>,
  maliciousHint: boolean,
): string {
  switch (providerId) {
    case 'virustotal': {
      const stats = (raw.data as Record<string, unknown> | undefined)?.attributes as Record<string, unknown> | undefined
      const last = stats?.last_analysis_stats as Record<string, number> | undefined
      if (last) {
        return `${last.malicious ?? 0}/${Object.values(last).reduce((a, b) => a + b, 0)} engines report malicious`
      }
      const mockStats = raw.last_analysis_stats as Record<string, number> | undefined
      if (mockStats) return `${mockStats.malicious ?? 0} malicious detections (mock)`
      return maliciousHint ? 'Malicious reputation detected' : 'No malicious detections'
    }
    case 'urlhaus': {
      const status = String(raw.url_status ?? raw.query_status ?? '')
      if (status === 'online' || raw.threat) return `Listed on URLhaus — ${raw.threat ?? 'malicious'}`
      if (status === 'no_results') return 'URL not found in URLhaus'
      return status ? `URLhaus: ${status}` : 'URLhaus lookup complete'
    }
    case 'urlscan': {
      const results = raw.results as unknown[] | undefined
      if (results?.length) return `${results.length} scan(s) found for domain`
      return 'No URLScan results for domain'
    }
    case 'google-safe-browsing': {
      const matches = raw.matches as unknown[] | undefined
      if (matches?.length) return `${matches.length} Safe Browsing threat match(es)`
      return 'No Safe Browsing threats found'
    }
    case 'alienvault-otx': {
      const pulse = raw.pulse_info as Record<string, unknown> | undefined
      const count = Number(pulse?.count ?? 0)
      return count > 0 ? `${count} OTX pulse(s) reference this indicator` : 'No OTX pulses for indicator'
    }
    case 'securitytrails': {
      const created = raw.created_date ?? (raw as Record<string, unknown>).created
      return created ? `Domain created ${created}` : 'SecurityTrails domain profile retrieved'
    }
    default:
      return 'Enrichment complete'
  }
}

export function providerIndicatesThreat(providerId: UrlIntelligenceProviderId, raw: Record<string, unknown>): number {
  switch (providerId) {
    case 'virustotal': {
      const attrs = ((raw.data as Record<string, unknown>)?.attributes ?? raw) as Record<string, unknown>
      const stats = attrs.last_analysis_stats as Record<string, number> | undefined
      if (!stats) return 0
      const total = Object.values(stats).reduce((a, b) => a + b, 0) || 1
      return Math.min(100, Math.round(((stats.malicious ?? 0) / total) * 100))
    }
    case 'urlhaus':
      return raw.url_status === 'online' || raw.threat ? 90 : 0
    case 'urlscan': {
      const results = raw.results as Record<string, unknown>[] | undefined
      const malicious = results?.some((r) => {
        const verdicts = r.verdicts as Record<string, unknown> | undefined
        const overall = verdicts?.overall as Record<string, unknown> | undefined
        return overall?.malicious === true
      })
      return malicious ? 75 : 0
    }
    case 'google-safe-browsing':
      return Array.isArray(raw.matches) && raw.matches.length > 0 ? 95 : 0
    case 'alienvault-otx': {
      const count = Number((raw.pulse_info as Record<string, unknown> | undefined)?.count ?? 0)
      return count >= 5 ? 70 : count > 0 ? 45 : 0
    }
    case 'securitytrails': {
      const created = String(raw.created_date ?? '')
      if (created.startsWith('2025') || created.startsWith('2026')) return 40
      return 0
    }
    default:
      return 0
  }
}

export async function enrichProvider(
  providerId: UrlIntelligenceProviderId,
  url: string,
  enabled: boolean,
): Promise<ProviderResult> {
  const start = performance.now()
  const name = INTEGRATION_MAP[providerId]?.name ?? providerId

  if (!enabled) {
    return {
      providerId,
      providerName: name,
      status: 'disabled',
      summary: `${name} integration is disabled`,
      raw: {},
      latencyMs: Math.round(performance.now() - start),
    }
  }

  const needsKey = providerRequiresKey(providerId)
  const hasKey = needsKey ? await integrationManager.hasApiKey(providerId) : true

  if (needsKey && !hasKey) {
    const mock = buildMockProviderResult(providerId, url, isSuspiciousTarget(url))
    return {
      ...mock,
      status: 'missing-key',
      summary: `No API key — ${mock.summary}`,
      latencyMs: Math.round(performance.now() - start),
    }
  }

  const attemptLive = canUseElectronBridge() && (needsKey ? hasKey : true)

  if (attemptLive) {
    try {
      const live = await fetchLiveProvider(providerId, url)
      if (live.ok) {
        const raw = asRecord(live.data)
        return {
          providerId,
          providerName: name,
          status: 'success',
          summary: summarizeProvider(providerId, raw, isSuspiciousTarget(url)),
          raw,
          latencyMs: Math.round(performance.now() - start),
        }
      }

      if (live.error === 'Missing API key') {
        const mock = buildMockProviderResult(providerId, url, isSuspiciousTarget(url))
        return {
          ...mock,
          status: 'missing-key',
          summary: `No API key — ${mock.summary}`,
          latencyMs: Math.round(performance.now() - start),
        }
      }

      const mock = buildMockProviderResult(providerId, url, isSuspiciousTarget(url))
      return {
        ...mock,
        status: 'error',
        summary: live.error ?? 'Provider request failed — showing simulated data',
        error: live.error,
        latencyMs: Math.round(performance.now() - start),
      }
    } catch (err) {
      const mock = buildMockProviderResult(providerId, url, isSuspiciousTarget(url))
      return {
        ...mock,
        status: 'error',
        summary: 'Provider error — showing simulated data',
        error: err instanceof Error ? err.message : 'Unknown error',
        latencyMs: Math.round(performance.now() - start),
      }
    }
  }

  const mock = buildMockProviderResult(providerId, url, isSuspiciousTarget(url))
  return {
    ...mock,
    status: 'mocked',
    latencyMs: Math.round(performance.now() - start),
  }
}

export interface EnrichProvidersOptions {
  enabledProviders?: Partial<Record<UrlIntelligenceProviderId, boolean>>
  providerIds?: UrlIntelligenceProviderId[]
}

export async function enrichAllProviders(
  targetUrl: string,
  options?: EnrichProvidersOptions,
): Promise<ProviderResult[]> {
  const ids = options?.providerIds ?? URL_INTELLIGENCE_PROVIDER_IDS
  return Promise.all(
    ids.map((providerId) => {
      const enabled = options?.enabledProviders?.[providerId] ?? true
      return enrichProvider(providerId, targetUrl, enabled)
    }),
  )
}

export async function enrichIpProvider(
  providerId: UrlIntelligenceProviderId,
  ip: string,
  enabled: boolean,
): Promise<ProviderResult> {
  const start = performance.now()
  const name = INTEGRATION_MAP[providerId]?.name ?? providerId

  if (!enabled) {
    return {
      providerId,
      providerName: name,
      status: 'disabled',
      summary: `${name} integration is disabled`,
      raw: {},
      latencyMs: Math.round(performance.now() - start),
    }
  }

  const needsKey = providerRequiresKey(providerId)
  const hasKey = needsKey ? await integrationManager.hasApiKey(providerId) : true
  const maliciousHint = isSuspiciousTarget(ip)

  if (needsKey && !hasKey) {
    const mock = buildMockProviderResult(providerId, ip, maliciousHint)
    return {
      ...mock,
      status: 'missing-key',
      summary: `No API key — simulated IP lookup for ${ip}`,
      raw: { ip, ...mock.raw },
      latencyMs: Math.round(performance.now() - start),
    }
  }

  if (window.electronAPI?.integrations?.queryIoc) {
    try {
      const live = await window.electronAPI.integrations.queryIoc(providerId, 'ip', ip)
      if (live.ok) {
        const raw = asRecord(live.data)
        return {
          providerId,
          providerName: name,
          status: 'success',
          summary: summarizeProvider(providerId, raw, maliciousHint),
          raw,
          latencyMs: Math.round(performance.now() - start),
        }
      }
    } catch {
      /* fall through */
    }
  }

  const mock = buildMockProviderResult(providerId, ip, maliciousHint)
  return {
    ...mock,
    status: window.electronAPI?.integrations?.queryIoc ? 'error' : 'mocked',
    summary: `Simulated IP enrichment for ${ip}`,
    raw: { ip, ...mock.raw },
    latencyMs: Math.round(performance.now() - start),
  }
}

export async function enrichHashProvider(
  providerId: UrlIntelligenceProviderId,
  hash: string,
  enabled: boolean,
): Promise<ProviderResult> {
  const start = performance.now()
  const name = INTEGRATION_MAP[providerId]?.name ?? providerId

  if (!enabled) {
    return {
      providerId,
      providerName: name,
      status: 'disabled',
      summary: `${name} integration is disabled`,
      raw: {},
      latencyMs: Math.round(performance.now() - start),
    }
  }

  if (providerId !== 'virustotal') {
    return {
      providerId,
      providerName: name,
      status: 'disabled',
      summary: `${name} does not support file hash lookups`,
      raw: {},
      latencyMs: Math.round(performance.now() - start),
    }
  }

  const hasKey = await integrationManager.hasApiKey('virustotal')
  const maliciousHint = hash.startsWith('a3f9d8c1')

  if (!hasKey) {
    const mock = buildMockProviderResult('virustotal', hash, maliciousHint)
    return {
      ...mock,
      status: 'missing-key',
      summary: `No API key — simulated hash lookup for ${hash.slice(0, 16)}…`,
      raw: { sha256: hash, ...mock.raw },
      latencyMs: Math.round(performance.now() - start),
    }
  }

  if (window.electronAPI?.integrations?.queryIoc) {
    try {
      const live = await window.electronAPI.integrations.queryIoc('virustotal', 'hash', hash)
      if (live.ok) {
        const raw = asRecord(live.data)
        return {
          providerId: 'virustotal',
          providerName: name,
          status: 'success',
          summary: summarizeProvider('virustotal', raw, maliciousHint),
          raw,
          latencyMs: Math.round(performance.now() - start),
        }
      }
    } catch {
      /* fall through */
    }
  }

  const mock = buildMockProviderResult('virustotal', hash, maliciousHint)
  return {
    ...mock,
    status: window.electronAPI?.integrations?.queryIoc ? 'error' : 'mocked',
    summary: `Simulated hash enrichment for ${hash.slice(0, 16)}…`,
    raw: { sha256: hash, ...mock.raw },
    latencyMs: Math.round(performance.now() - start),
  }
}
