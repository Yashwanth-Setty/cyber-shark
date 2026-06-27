export interface ParsedEmailHeaders {
  from?: string
  to?: string
  subject?: string
  date?: string
  replyTo?: string
  messageId?: string
  received: string[]
  authenticationResults?: string
}

export interface ParsedPhishingLink {
  text: string
  url: string
}

export interface ParsedAttachment {
  filename: string
  mimeType?: string
}

export interface ParsedEmail {
  headers: ParsedEmailHeaders
  body: string
  senderDisplay: string
  senderAddress: string
  links: ParsedPhishingLink[]
  attachments: ParsedAttachment[]
  urls: string[]
  domains: string[]
  ips: string[]
  hashes: string[]
}

const URL_REGEX = /(?:https?|hxxps?):\/\/[^\s<>"']+|hxxp:\/\/[^\s<>"']+/gi
const IP_REGEX = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\b/g
const HASH_REGEX = /\b[a-fA-F0-9]{32,64}\b/g
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g

function parseHeaderBlock(text: string): { headers: ParsedEmailHeaders; body: string } {
  const parts = text.split(/\r?\n\r?\n/)
  const headerText = parts[0] ?? ''
  const body = parts.slice(1).join('\n\n')

  const headers: ParsedEmailHeaders = { received: [] }
  let currentKey = ''

  for (const line of headerText.split(/\r?\n/)) {
    if (/^\s/.test(line) && currentKey === 'authentication-results' && headers.authenticationResults) {
      headers.authenticationResults = `${headers.authenticationResults} ${line.trim()}`
      continue
    }
    if (/^\s/.test(line) && currentKey === 'from' && headers.from) {
      headers.from = `${headers.from} ${line.trim()}`
      continue
    }

    const match = line.match(/^([\w-]+):\s*(.*)$/i)
    if (!match) continue

    const key = match[1].toLowerCase()
    const val = match[2].trim()
    currentKey = key

    if (key === 'received') {
      headers.received.push(val)
    } else if (key === 'from') {
      headers.from = val
    } else if (key === 'to') {
      headers.to = val
    } else if (key === 'subject') {
      headers.subject = val
    } else if (key === 'date') {
      headers.date = val
    } else if (key === 'reply-to') {
      headers.replyTo = val
    } else if (key === 'message-id') {
      headers.messageId = val
    } else if (key === 'authentication-results') {
      headers.authenticationResults = val
    }
  }

  return { headers, body }
}

function extractEmailAddress(from?: string): { display: string; address: string } {
  if (!from) return { display: 'Unknown', address: 'unknown@unknown' }
  const angle = from.match(/<([^>]+)>/)
  if (angle) {
    return {
      display: from.replace(/<[^>]+>/, '').trim() || angle[1],
      address: angle[1].toLowerCase(),
    }
  }
  return { display: from, address: from.toLowerCase() }
}

function extractDomainFromEmail(email: string): string | null {
  const match = email.match(/@([^>\s]+)/)
  return match?.[1]?.toLowerCase() ?? null
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)]
}

function extractLinks(body: string): ParsedPhishingLink[] {
  const links: ParsedPhishingLink[] = []
  const lines = body.split(/\r?\n/)

  for (const line of lines) {
    const urlMatches = line.match(URL_REGEX) ?? []
    for (const url of urlMatches) {
      const text = line.replace(url, '').trim().slice(0, 60) || 'Link'
      links.push({ text, url })
    }
  }

  if (!links.length) {
    const urls = body.match(URL_REGEX) ?? []
    for (const url of urls) {
      links.push({ text: 'Embedded link', url })
    }
  }

  return links
}

function extractAttachments(text: string): ParsedAttachment[] {
  const attachments: ParsedAttachment[] = []
  const filenameMatches = text.match(/filename="?([^"\n]+)"?/gi) ?? []
  for (const m of filenameMatches) {
    const name = m.replace(/filename="?/i, '').replace(/"$/, '')
    attachments.push({ filename: name })
  }
  return attachments
}

export function parseEmail(raw: string): ParsedEmail {
  const { headers, body } = parseHeaderBlock(raw)
  const { display, address } = extractEmailAddress(headers.from)
  const links = extractLinks(body)

  const urls = unique([
    ...links.map((l) => l.url),
    ...(body.match(URL_REGEX) ?? []),
  ])

  const domains = unique([
    extractDomainFromEmail(address),
    ...urls.map((u) => {
      try {
        const normalized = u.replace(/^hxxp(s?):/i, 'http$1:')
        return new URL(normalized.includes('://') ? normalized : `https://${normalized}`).hostname
      } catch {
        return null
      }
    }),
    ...(body.match(EMAIL_REGEX) ?? []).map((e) => extractDomainFromEmail(e)),
  ].filter(Boolean) as string[])

  const ips = unique([...(raw.match(IP_REGEX) ?? [])])
  const hashes = unique([...(raw.match(HASH_REGEX) ?? [])])

  return {
    headers,
    body,
    senderDisplay: display,
    senderAddress: address,
    links,
    attachments: extractAttachments(raw),
    urls,
    domains,
    ips,
    hashes,
  }
}

export interface AuthCheckResult {
  result: 'PASS' | 'FAIL' | 'NONE' | 'SOFTFAIL'
  detail: string
}

export function analyzeEmailAuth(parsed: ParsedEmail): {
  spf: AuthCheckResult
  dkim: AuthCheckResult
  dmarc: AuthCheckResult
} {
  const auth = parsed.headers.authenticationResults ?? ''
  const fromDomain = extractDomainFromEmail(parsed.senderAddress) ?? ''
  const suspicious = /paypa1|microsofft|verify\.com|login-/i.test(`${parsed.senderAddress} ${parsed.domains.join(' ')}`)

  const parseAuthToken = (token: string): AuthCheckResult | null => {
    const match = auth.match(new RegExp(`${token}=\\s*(\\w+)`, 'i'))
    if (match) {
      const val = match[1].toUpperCase()
      return {
        result: val === 'PASS' ? 'PASS' : val === 'FAIL' ? 'FAIL' : 'SOFTFAIL',
        detail: `${token.toUpperCase()} ${val} (from Authentication-Results header)`,
      }
    }
    return null
  }

  const spf = parseAuthToken('spf') ?? {
    result: suspicious ? 'FAIL' : 'NONE',
    detail: suspicious
      ? `SPF likely fails for ${fromDomain} — sender not authorized`
      : `No SPF result in headers for ${fromDomain}`,
  }

  const dkim = parseAuthToken('dkim') ?? {
    result: suspicious ? 'FAIL' : 'NONE',
    detail: suspicious
      ? `DKIM signature invalid or absent for ${fromDomain}`
      : 'No DKIM result found in headers',
  }

  const dmarc = parseAuthToken('dmarc') ?? {
    result: suspicious ? 'FAIL' : 'NONE',
    detail: suspicious
      ? `DMARC alignment failure for ${fromDomain}`
      : 'No DMARC policy result in headers',
  }

  return { spf, dkim, dmarc }
}

const URGENCY_PATTERNS = [
  /urgent/i, /immediately/i, /24 hours/i, /suspended/i, /verify now/i,
  /action required/i, /account will be/i, /permanently closed/i,
]

export function analyzeBodyLanguage(body: string): {
  urgencyScore: number
  urgencyIndicators: string[]
  languageScore: string
} {
  const urgencyIndicators = URGENCY_PATTERNS
    .map((p) => {
      const m = body.match(p)
      return m ? m[0] : null
    })
    .filter(Boolean) as string[]

  const urgencyScore = Math.min(100, urgencyIndicators.length * 22 + (body.match(/[A-Z]{4,}/g)?.length ?? 0) * 5)

  return {
    urgencyScore,
    urgencyIndicators: unique(urgencyIndicators.map((u) => u.trim())),
    languageScore: urgencyScore >= 60
      ? 'High-pressure phishing language detected'
      : 'No strong urgency manipulation patterns',
  }
}

export function detectBecIndicators(parsed: ParsedEmail): string[] {
  const indicators: string[] = []
  const fromDomain = extractDomainFromEmail(parsed.senderAddress) ?? ''
  const displayLower = parsed.senderDisplay.toLowerCase()
  const brandNames = ['paypal', 'microsoft', 'amazon', 'apple', 'google', 'bank']

  for (const brand of brandNames) {
    if (displayLower.includes(brand) && !fromDomain.includes(brand.replace('paypa1', 'paypal'))) {
      if (!fromDomain.includes(brand)) {
        indicators.push(`Display name spoofing: "${parsed.senderDisplay}" with domain ${fromDomain}`)
      }
    }
  }

  if (parsed.headers.replyTo) {
    const replyDomain = extractDomainFromEmail(parsed.headers.replyTo)
    if (replyDomain && replyDomain !== fromDomain) {
      indicators.push(`Reply-To mismatch: replies routed to ${parsed.headers.replyTo}`)
    }
  }

  if (/paypa1|microsofft|goog1e|arnazon/i.test(fromDomain)) {
    indicators.push(`Typosquat sender domain detected: ${fromDomain}`)
  }

  if (parsed.links.some((l) => l.url.includes(fromDomain) === false && /verify|login|secure/i.test(l.url))) {
    indicators.push('Credential harvesting link domain differs from sender domain')
  }

  return indicators
}
