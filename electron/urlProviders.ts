import { URL } from 'url'

export type UrlProviderId =
  | 'virustotal'
  | 'urlhaus'
  | 'urlscan'
  | 'google-safe-browsing'
  | 'alienvault-otx'
  | 'securitytrails'

export type IocType = 'url' | 'domain' | 'ip' | 'hash'

export interface ProviderFetchResult {
  ok: boolean
  data?: unknown
  error?: string
  statusCode?: number
}

function extractDomain(targetUrl: string): string {
  try {
    const parsed = new URL(targetUrl.includes('://') ? targetUrl : `https://${targetUrl}`)
    return parsed.hostname
  } catch {
    return targetUrl.replace(/^https?:\/\//, '').split('/')[0] ?? targetUrl
  }
}

async function readJson(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return { raw: text }
  }
}

async function fetchVirusTotal(domain: string, apiKey: string): Promise<ProviderFetchResult> {
  const res = await fetch(`https://www.virustotal.com/api/v3/domains/${encodeURIComponent(domain)}`, {
    headers: { 'x-apikey': apiKey, Accept: 'application/json' },
  })
  const data = await readJson(res)
  if (!res.ok) {
    return { ok: false, statusCode: res.status, error: `VirusTotal HTTP ${res.status}`, data }
  }
  return { ok: true, statusCode: res.status, data }
}

async function fetchUrlhaus(targetUrl: string): Promise<ProviderFetchResult> {
  const body = new URLSearchParams({ url: targetUrl })
  const res = await fetch('https://urlhaus-api.abuse.ch/v1/url/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: body.toString(),
  })
  const data = await readJson(res)
  if (!res.ok) {
    return { ok: false, statusCode: res.status, error: `URLhaus HTTP ${res.status}`, data }
  }
  return { ok: true, statusCode: res.status, data }
}

async function fetchUrlscan(domain: string, apiKey: string): Promise<ProviderFetchResult> {
  const res = await fetch(
    `https://urlscan.io/api/v1/search/?q=domain:${encodeURIComponent(domain)}&size=5`,
    { headers: { 'API-Key': apiKey, Accept: 'application/json' } },
  )
  const data = await readJson(res)
  if (!res.ok) {
    return { ok: false, statusCode: res.status, error: `URLScan HTTP ${res.status}`, data }
  }
  return { ok: true, statusCode: res.status, data }
}

async function fetchGoogleSafeBrowsing(targetUrl: string, apiKey: string): Promise<ProviderFetchResult> {
  const payload = {
    client: { clientId: 'cyber-shark', clientVersion: '1.0.0' },
    threatInfo: {
      threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
      platformTypes: ['ANY_PLATFORM'],
      threatEntryTypes: ['URL'],
      threatEntries: [{ url: targetUrl }],
    },
  }
  const res = await fetch(
    `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    },
  )
  const data = await readJson(res)
  if (!res.ok) {
    return { ok: false, statusCode: res.status, error: `Safe Browsing HTTP ${res.status}`, data }
  }
  return { ok: true, statusCode: res.status, data }
}

async function fetchAlienVaultOtx(domain: string, apiKey: string): Promise<ProviderFetchResult> {
  const res = await fetch(
    `https://otx.alienvault.com/api/v1/indicators/domain/${encodeURIComponent(domain)}/general`,
    { headers: { 'X-OTX-API-KEY': apiKey, Accept: 'application/json' } },
  )
  const data = await readJson(res)
  if (!res.ok) {
    return { ok: false, statusCode: res.status, error: `OTX HTTP ${res.status}`, data }
  }
  return { ok: true, statusCode: res.status, data }
}

async function fetchSecurityTrails(domain: string, apiKey: string): Promise<ProviderFetchResult> {
  const res = await fetch(`https://api.securitytrails.com/v1/domain/${encodeURIComponent(domain)}`, {
    headers: { APIKEY: apiKey, Accept: 'application/json' },
  })
  const data = await readJson(res)
  if (!res.ok) {
    return { ok: false, statusCode: res.status, error: `SecurityTrails HTTP ${res.status}`, data }
  }
  return { ok: true, statusCode: res.status, data }
}

async function fetchVirusTotalIp(ip: string, apiKey: string): Promise<ProviderFetchResult> {
  const res = await fetch(`https://www.virustotal.com/api/v3/ip_addresses/${encodeURIComponent(ip)}`, {
    headers: { 'x-apikey': apiKey, Accept: 'application/json' },
  })
  const data = await readJson(res)
  if (!res.ok) {
    return { ok: false, statusCode: res.status, error: `VirusTotal IP HTTP ${res.status}`, data }
  }
  return { ok: true, statusCode: res.status, data }
}

async function fetchAlienVaultOtxIp(ip: string, apiKey: string): Promise<ProviderFetchResult> {
  const res = await fetch(
    `https://otx.alienvault.com/api/v1/indicators/IPv4/${encodeURIComponent(ip)}/general`,
    { headers: { 'X-OTX-API-KEY': apiKey, Accept: 'application/json' } },
  )
  const data = await readJson(res)
  if (!res.ok) {
    return { ok: false, statusCode: res.status, error: `OTX IP HTTP ${res.status}`, data }
  }
  return { ok: true, statusCode: res.status, data }
}

async function fetchVirusTotalHash(hash: string, apiKey: string): Promise<ProviderFetchResult> {
  const res = await fetch(`https://www.virustotal.com/api/v3/files/${encodeURIComponent(hash)}`, {
    headers: { 'x-apikey': apiKey, Accept: 'application/json' },
  })
  const data = await readJson(res)
  if (!res.ok) {
    return { ok: false, statusCode: res.status, error: `VirusTotal hash HTTP ${res.status}`, data }
  }
  return { ok: true, statusCode: res.status, data }
}

export async function queryUrlProvider(
  providerId: UrlProviderId,
  targetUrl: string,
  getApiKey: (integrationId: string) => string | null,
): Promise<ProviderFetchResult> {
  const domain = extractDomain(targetUrl)

  try {
    switch (providerId) {
      case 'virustotal': {
        const key = getApiKey('virustotal')
        if (!key) return { ok: false, error: 'Missing API key' }
        return fetchVirusTotal(domain, key)
      }
      case 'urlhaus':
        return fetchUrlhaus(targetUrl)
      case 'urlscan': {
        const key = getApiKey('urlscan')
        if (!key) return { ok: false, error: 'Missing API key' }
        return fetchUrlscan(domain, key)
      }
      case 'google-safe-browsing': {
        const key = getApiKey('google-safe-browsing')
        if (!key) return { ok: false, error: 'Missing API key' }
        return fetchGoogleSafeBrowsing(targetUrl, key)
      }
      case 'alienvault-otx': {
        const key = getApiKey('alienvault-otx')
        if (!key) return { ok: false, error: 'Missing API key' }
        return fetchAlienVaultOtx(domain, key)
      }
      case 'securitytrails': {
        const key = getApiKey('securitytrails')
        if (!key) return { ok: false, error: 'Missing API key' }
        return fetchSecurityTrails(domain, key)
      }
      default:
        return { ok: false, error: `Unknown provider: ${providerId}` }
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Provider request failed',
    }
  }
}

export async function queryIocProvider(
  providerId: UrlProviderId,
  iocType: IocType,
  value: string,
  getApiKey: (integrationId: string) => string | null,
): Promise<ProviderFetchResult> {
  if (iocType === 'ip') {
    try {
      switch (providerId) {
        case 'virustotal': {
          const key = getApiKey('virustotal')
          if (!key) return { ok: false, error: 'Missing API key' }
          return fetchVirusTotalIp(value, key)
        }
        case 'alienvault-otx': {
          const key = getApiKey('alienvault-otx')
          if (!key) return { ok: false, error: 'Missing API key' }
          return fetchAlienVaultOtxIp(value, key)
        }
        default:
          return { ok: false, error: `Provider ${providerId} does not support IP lookups` }
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Provider request failed',
      }
    }
  }

  if (iocType === 'hash') {
    try {
      if (providerId === 'virustotal') {
        const key = getApiKey('virustotal')
        if (!key) return { ok: false, error: 'Missing API key' }
        return fetchVirusTotalHash(value, key)
      }
      return { ok: false, error: `Provider ${providerId} does not support hash lookups` }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Provider request failed',
      }
    }
  }

  const targetUrl = iocType === 'domain' ? `https://${value}` : value
  return queryUrlProvider(providerId, targetUrl, getApiKey)
}
