/** Providers used during URL Analysis enrichment. */
export const URL_INTELLIGENCE_PROVIDER_IDS = [
  'virustotal',
  'urlhaus',
  'urlscan',
  'google-safe-browsing',
  'alienvault-otx',
  'securitytrails',
] as const

export type UrlIntelligenceProviderId = (typeof URL_INTELLIGENCE_PROVIDER_IDS)[number]

export const URL_INTELLIGENCE_PROVIDER_SET = new Set<string>(URL_INTELLIGENCE_PROVIDER_IDS)

export function isUrlIntelligenceProvider(id: string): id is UrlIntelligenceProviderId {
  return URL_INTELLIGENCE_PROVIDER_SET.has(id)
}
