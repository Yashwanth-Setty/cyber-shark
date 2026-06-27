import type { IntegrationId } from '@/config/integrations'

/** Prototype mock payloads returned when no API key is configured. */
export const MOCK_TEST_SAMPLES: Record<IntegrationId, Record<string, unknown>> = {
  openai: {
    model: 'gpt-4o',
    status: 'ready',
    embeddings: 'text-embedding-3-small',
  },
  virustotal: {
    endpoint: '/api/v3/domains/example.com',
    malicious: 4,
    suspicious: 2,
    harmless: 68,
    undetected: 22,
  },
  abuseipdb: {
    ipAddress: '185.220.101.45',
    abuseConfidenceScore: 92,
    totalReports: 847,
    countryCode: 'DE',
  },
  urlscan: {
    uuid: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    url: 'https://example-phish.test/login',
    verdicts: { malicious: true, categories: ['phishing'] },
  },
  'alienvault-otx': {
    pulseCount: 12,
    indicator: '185.220.101.45',
  },
  shodan: {
    ip: '185.220.101.45',
    ports: [22, 80, 443],
    org: 'Example Hosting Ltd',
    tags: ['tor', 'proxy'],
  },
  greynoise: {
    ip: '185.220.101.45',
    classification: 'malicious',
    noise: true,
    riot: false,
  },
  censys: {
    ip: '185.220.101.45',
    services: [{ port: 443, protocol: 'HTTPS' }],
    autonomous_system: { name: 'Example ASN' },
  },
  ipinfo: {
    ip: '185.220.101.45',
    city: 'Frankfurt',
    country: 'DE',
    org: 'AS12345 Example Network',
  },
  securitytrails: {
    domain: 'example-phish.test',
    subdomains: 14,
    aRecords: ['185.220.101.45'],
  },
  'google-safe-browsing': {
    matches: [{ threatType: 'SOCIAL_ENGINEERING', platformType: 'ANY_PLATFORM' }],
    threatEntryType: 'URL',
  },
  haveibeenpwned: {
    breachCount: 3,
    email: 'analyst@example.com',
    breaches: ['ExampleCorp2024', 'LegacyForum2019'],
  },
  malwarebazaar: {
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    signature: 'Emotet',
    fileType: 'exe',
  },
  urlhaus: {
    url: 'https://malware-delivery.test/payload.exe',
    threat: 'malware_download',
    status: 'online',
  },
  'feodo-tracker': {
    ip: '185.220.101.45',
    port: 8080,
    malware: 'Emotet',
    status: 'active',
  },
  'mitre-attack': {
    technique: 'T1566.001',
    name: 'Spearphishing Attachment',
    tactic: 'Initial Access',
    source: 'local-dataset',
  },
  'cisa-kev': {
    cve: 'CVE-2024-12345',
    vendor: 'Example Vendor',
    product: 'Example Product',
    dateAdded: '2024-11-01',
  },
  nvd: {
    cve: 'CVE-2024-12345',
    cvssScore: 9.8,
    severity: 'CRITICAL',
    published: '2024-10-15',
  },
}

export function getMockSample(integrationId: IntegrationId): Record<string, unknown> {
  return MOCK_TEST_SAMPLES[integrationId] ?? { status: 'mock', integrationId }
}
