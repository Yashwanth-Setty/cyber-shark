import type { UrlIntelligenceProviderId } from '@/config/urlIntelligenceProviders'
import type { ProviderResult } from './types'
import { enrichAllProviders, enrichIpProvider, enrichHashProvider, providerIndicatesThreat } from './providerEnrichment'

export type IocEnrichmentType = 'url' | 'domain' | 'ip' | 'hash'

export interface IocEnrichmentResult {
  iocType: IocEnrichmentType
  value: string
  providers: ProviderResult[]
  threatScore: number
}

const URL_PROVIDERS: UrlIntelligenceProviderId[] = [
  'virustotal', 'urlhaus', 'urlscan', 'google-safe-browsing', 'alienvault-otx', 'securitytrails',
]

const DOMAIN_PROVIDERS: UrlIntelligenceProviderId[] = [
  'virustotal', 'urlscan', 'google-safe-browsing', 'alienvault-otx', 'securitytrails',
]

const IP_PROVIDERS: UrlIntelligenceProviderId[] = ['virustotal', 'alienvault-otx']

const HASH_PROVIDERS: UrlIntelligenceProviderId[] = ['virustotal']

function normalizeTarget(iocType: IocEnrichmentType, value: string): string {
  const v = value.trim()
  if (iocType === 'url') {
    const cleaned = v.replace(/^hxxp(s?):/i, 'http$1:')
    return cleaned.includes('://') ? cleaned : `https://${cleaned}`
  }
  if (iocType === 'domain') {
    return `https://${v.replace(/^https?:\/\//, '').split('/')[0]}`
  }
  return v
}

function providerThreatScore(providers: ProviderResult[]): number {
  if (!providers.length) return 0
  return Math.max(...providers.map((p) => providerIndicatesThreat(p.providerId, p.raw)), 0)
}

function filterEnabled(
  ids: UrlIntelligenceProviderId[],
  enabledProviders?: Partial<Record<UrlIntelligenceProviderId, boolean>>,
): Partial<Record<UrlIntelligenceProviderId, boolean>> {
  return ids.reduce((acc, id) => {
    acc[id] = enabledProviders?.[id] ?? true
    return acc
  }, {} as Partial<Record<UrlIntelligenceProviderId, boolean>>)
}

/** Enrich a single IOC across applicable intelligence providers. */
export async function enrichIoc(
  iocType: IocEnrichmentType,
  value: string,
  enabledProviders?: Partial<Record<UrlIntelligenceProviderId, boolean>>,
): Promise<IocEnrichmentResult> {
  if (iocType === 'ip') {
    const providers = await Promise.all(
      IP_PROVIDERS.map((providerId) =>
        enrichIpProvider(providerId, value, enabledProviders?.[providerId] ?? true),
      ),
    )
    return { iocType, value, providers, threatScore: providerThreatScore(providers) }
  }

  if (iocType === 'hash') {
    const providers = await Promise.all(
      HASH_PROVIDERS.map((providerId) =>
        enrichHashProvider(providerId, value, enabledProviders?.[providerId] ?? true),
      ),
    )
    return { iocType, value, providers, threatScore: providerThreatScore(providers) }
  }

  const providerIds = iocType === 'url' ? URL_PROVIDERS : DOMAIN_PROVIDERS
  const target = normalizeTarget(iocType, value)
  const providers = await enrichAllProviders(target, {
    providerIds,
    enabledProviders: filterEnabled(providerIds, enabledProviders),
  })

  return {
    iocType,
    value,
    providers,
    threatScore: providerThreatScore(providers),
  }
}
