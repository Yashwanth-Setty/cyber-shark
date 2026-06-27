/**
 * Central integration registry.
 * To add a new provider: append an entry here and optional key validation in manager.
 */

export type IntegrationCategory = 'api-key' | 'no-key'

export interface IntegrationDefinition {
  id: string
  name: string
  category: IntegrationCategory
  description: string
  docsUrl: string
  keyPlaceholder?: string
  keyHint?: string
  /** Optional pattern hint for prototype validation */
  keyMinLength?: number
}

export const INTEGRATION_REGISTRY: IntegrationDefinition[] = [
  // — API key integrations —
  {
    id: 'openai',
    name: 'OpenAI',
    category: 'api-key',
    description: 'GPT chat for Security Assistant and AI Copilot. Embeddings for semantic search.',
    docsUrl: 'https://platform.openai.com/docs/api-reference',
    keyPlaceholder: 'Enter OpenAI API key (sk-…)…',
    keyHint: 'API key from platform.openai.com. Also configurable via .env as OPENAI_API_KEY.',
    keyMinLength: 20,
  },
  {
    id: 'virustotal',
    name: 'VirusTotal',
    category: 'api-key',
    description: 'File, URL, domain, and IP reputation intelligence.',
    docsUrl: 'https://developers.virustotal.com/reference/overview',
    keyPlaceholder: 'Enter VirusTotal API key…',
    keyHint: '64-character key from your VirusTotal account settings.',
    keyMinLength: 32,
  },
  {
    id: 'abuseipdb',
    name: 'AbuseIPDB',
    category: 'api-key',
    description: 'IP abuse confidence scoring and reporting.',
    docsUrl: 'https://docs.abuseipdb.com/',
    keyPlaceholder: 'Enter AbuseIPDB API key…',
    keyHint: 'API key from AbuseIPDB account dashboard.',
    keyMinLength: 16,
  },
  {
    id: 'urlscan',
    name: 'URLScan.io',
    category: 'api-key',
    description: 'URL scanning, screenshots, and DOM analysis.',
    docsUrl: 'https://urlscan.io/docs/api/',
    keyPlaceholder: 'Enter URLScan.io API key…',
    keyHint: 'API key from urlscan.io user settings.',
    keyMinLength: 20,
  },
  {
    id: 'alienvault-otx',
    name: 'AlienVault OTX',
    category: 'api-key',
    description: 'Open threat exchange pulses, IOCs, and adversary context.',
    docsUrl: 'https://otx.alienvault.com/api',
    keyPlaceholder: 'Enter OTX API key…',
    keyHint: 'API key from OTX account settings.',
    keyMinLength: 16,
  },
  {
    id: 'shodan',
    name: 'Shodan',
    category: 'api-key',
    description: 'Internet-wide asset and exposure discovery.',
    docsUrl: 'https://developer.shodan.io/api',
    keyPlaceholder: 'Enter Shodan API key…',
    keyHint: 'Account API key from Shodan developer portal.',
    keyMinLength: 16,
  },
  {
    id: 'greynoise',
    name: 'GreyNoise',
    category: 'api-key',
    description: 'Internet background noise and mass-scan classification.',
    docsUrl: 'https://docs.greynoise.io/docs/public-api',
    keyPlaceholder: 'Enter GreyNoise API key…',
    keyHint: 'API key from GreyNoise account settings.',
    keyMinLength: 16,
  },
  {
    id: 'censys',
    name: 'Censys',
    category: 'api-key',
    description: 'Certificate, host, and attack surface visibility.',
    docsUrl: 'https://search.censys.io/api',
    keyPlaceholder: 'Enter Censys API token…',
    keyHint: 'Personal access token from Censys account.',
    keyMinLength: 8,
  },
  {
    id: 'ipinfo',
    name: 'IPinfo',
    category: 'api-key',
    description: 'IP geolocation, ASN, and privacy context.',
    docsUrl: 'https://ipinfo.io/developers',
    keyPlaceholder: 'Enter IPinfo token…',
    keyHint: 'Access token from IPinfo dashboard.',
    keyMinLength: 8,
  },
  {
    id: 'securitytrails',
    name: 'SecurityTrails',
    category: 'api-key',
    description: 'DNS history, subdomain discovery, and WHOIS data.',
    docsUrl: 'https://docs.securitytrails.com/docs/overview',
    keyPlaceholder: 'Enter SecurityTrails API key…',
    keyHint: 'API key from SecurityTrails account.',
    keyMinLength: 16,
  },
  {
    id: 'google-safe-browsing',
    name: 'Google Safe Browsing',
    category: 'api-key',
    description: 'Google threat lists for phishing, malware, and unwanted software.',
    docsUrl: 'https://developers.google.com/safe-browsing/v4/reference/rest',
    keyPlaceholder: 'Enter Safe Browsing API key…',
    keyHint: 'API key from Google Cloud Console (Safe Browsing API enabled).',
    keyMinLength: 20,
  },
  {
    id: 'haveibeenpwned',
    name: 'Have I Been Pwned',
    category: 'api-key',
    description: 'Breached credential and account exposure lookups.',
    docsUrl: 'https://haveibeenpwned.com/API/v3',
    keyPlaceholder: 'Enter HIBP API key…',
    keyHint: 'API key from haveibeenpwned.com/API/Key',
    keyMinLength: 8,
  },

  // — No-key integrations —
  {
    id: 'malwarebazaar',
    name: 'MalwareBazaar',
    category: 'no-key',
    description: 'Community malware sample intelligence feed.',
    docsUrl: 'https://bazaar.abuse.ch/api/',
  },
  {
    id: 'urlhaus',
    name: 'URLhaus',
    category: 'no-key',
    description: 'Malicious URL distribution and payload tracking.',
    docsUrl: 'https://urlhaus-api.abuse.ch/',
  },
  {
    id: 'feodo-tracker',
    name: 'Feodo Tracker',
    category: 'no-key',
    description: 'Feodo/Emotet/Dridex botnet C2 IOC feed.',
    docsUrl: 'https://feodotracker.abuse.ch/',
  },
  {
    id: 'mitre-attack',
    name: 'MITRE ATT&CK',
    category: 'no-key',
    description: 'Local ATT&CK technique and tactic dataset.',
    docsUrl: 'https://attack.mitre.org/',
  },
  {
    id: 'cisa-kev',
    name: 'CISA KEV',
    category: 'no-key',
    description: 'Known Exploited Vulnerabilities catalog.',
    docsUrl: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
  },
  {
    id: 'nvd',
    name: 'NVD',
    category: 'no-key',
    description: 'National Vulnerability Database CVE metadata.',
    docsUrl: 'https://nvd.nist.gov/developers/vulnerabilities',
  },
]

export const INTEGRATION_IDS = INTEGRATION_REGISTRY.map((i) => i.id) as [
  string,
  ...string[],
]

export type IntegrationId = (typeof INTEGRATION_REGISTRY)[number]['id']

export const INTEGRATION_MAP = Object.fromEntries(
  INTEGRATION_REGISTRY.map((def) => [def.id, def]),
) as Record<IntegrationId, IntegrationDefinition>

export function getIntegrationsByCategory(category: IntegrationCategory) {
  return INTEGRATION_REGISTRY.filter((i) => i.category === category)
}
