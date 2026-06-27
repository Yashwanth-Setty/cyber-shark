import type { ThreatLevel } from '@/store'
import type { InvestigationStatus } from '@/design/tokens'
import type { ProviderResult } from '@/services/intelligence/types'
import type { IocEnrichmentResult } from '@/services/intelligence/iocEnrichment'

export type EvidenceType = 'email' | 'screenshot' | 'document' | 'url' | 'log' | 'firewall'
export type EvidenceStatus = 'new' | 'analyzing' | 'reviewed' | 'flagged'
export type SourceModule = 'url' | 'email' | 'document' | 'upload' | 'manual'

export interface TimelineEvent {
  id: string
  time: string
  title: string
  description: string
  severity: ThreatLevel
  source: string
}

export interface EvidenceItem {
  id: string
  type: EvidenceType
  title: string
  subtitle: string
  riskScore: number
  threatLevel: ThreatLevel
  status: EvidenceStatus
  timestamp: Date
  pinned: boolean
  summary: string
  aiSummary: string
  riskExplanation: string
  iocs: { type: string; value: string; severity: string }[]
  mitreTechniques: { id: string; name: string; tactic: string }[]
  recommendedActions: string[]
  timeline: TimelineEvent[]
  correlatedIds: string[]
  fileSize?: string
  /** Module that produced this evidence */
  sourceModule?: SourceModule
  /** Stable key for duplicate detection */
  dedupeKey?: string
  /** Direct provider enrichment (URL analysis) */
  providers?: ProviderResult[]
  /** Per-IOC provider enrichment (email/document) */
  iocEnrichment?: IocEnrichmentResult[]
}

export interface WorkspaceCase {
  id: string
  caseId: string
  title: string
  subtitle: string
  overallRiskScore: number
  threatLevel: ThreatLevel
  incidentSummary: string
  reviewed: boolean
  createdAt: Date
  analystNotes: string[]
  owner?: string
  tags?: string[]
  status?: InvestigationStatus
}

export const INVESTIGATION_PROGRESS_STEPS = [
  'Evidence Collected',
  'IOC Extracted',
  'MITRE Mapped',
  'AI Summary Ready',
] as const

export const CASE_CONTEXT = {
  owner: 'Yashwanth Setty',
  assignedAnalyst: 'Y. Setty',
  businessImpact: 'Finance Operations — Credential & Payment Fraud Risk',
  confidence: 78,
  priority: 'P1' as const,
  trend: 'up' as const,
  industry: 'Financial Services',
}

export type TagCategory = 'threatType' | 'threatActor' | 'industry' | 'businessImpact'

export const TAG_CATEGORY_CONFIG: {
  category: TagCategory
  label: string
  tags: string[]
}[] = [
  { category: 'threatType', label: 'Threat Type', tags: ['phishing', 'credential-harvest'] },
  { category: 'threatActor', label: 'Threat Actor', tags: ['fin7'] },
  { category: 'industry', label: 'Industry', tags: [] as string[] },
  { category: 'businessImpact', label: 'Business Impact', tags: ['finance-target'] },
]

export interface IncidentBriefSection {
  id: string
  title: string
  points: string[]
}

export const INCIDENT_BRIEF_SECTIONS: IncidentBriefSection[] = [
  {
    id: 'vector',
    title: 'Initial Vector',
    points: [
      'Spear-phishing email targeting finance department',
      'Malicious PDF drops PowerShell cradle payload',
    ],
  },
  {
    id: 'infrastructure',
    title: 'Infrastructure',
    points: [
      'Credential harvest via microsofft-login.ru',
      'C2 beaconing to Tor exit 185.220.101.45',
    ],
  },
  {
    id: 'post-compromise',
    title: 'Post-Compromise',
    points: [
      'RDP brute-force attempts from external IP',
      'Outbound C2 blocked at firewall perimeter',
    ],
  },
  {
    id: 'attribution',
    title: 'Attribution & Response',
    points: [
      '78% confidence — FIN7-style campaign TTPs',
      'Immediate containment and credential reset required',
    ],
  },
]

export const CORRELATION_NODES = [
  { id: 'email', label: 'Phishing Email', x: 15, y: 50, color: '#8b5cf6' },
  { id: 'screenshot', label: 'Fake Login', x: 35, y: 25, color: '#06b6d4' },
  { id: 'document', label: 'Malicious PDF', x: 35, y: 75, color: '#f97316' },
  { id: 'url', label: 'C2 URL', x: 55, y: 40, color: '#ef4444' },
  { id: 'log', label: 'Windows Events', x: 75, y: 30, color: '#eab308' },
  { id: 'firewall', label: 'Firewall Log', x: 75, y: 70, color: '#10b981' },
  { id: 'c2', label: '185.220.101.45', x: 90, y: 50, color: '#ef4444' },
]

export const CORRELATION_EDGES = [
  { from: 'email', to: 'url' },
  { from: 'email', to: 'screenshot' },
  { from: 'screenshot', to: 'url' },
  { from: 'document', to: 'url' },
  { from: 'url', to: 'c2' },
  { from: 'log', to: 'c2' },
  { from: 'firewall', to: 'c2' },
  { from: 'email', to: 'document' },
]

export const WORKSPACE_CASE: WorkspaceCase = {
  id: 'ws-001',
  caseId: 'INV-20250626-0042',
  title: 'Operation Shadow Invoice',
  subtitle: 'Multi-stage phishing campaign targeting finance team',
  overallRiskScore: 91,
  threatLevel: 'critical',
  incidentSummary: `A coordinated spear-phishing campaign was detected targeting the finance department. The attack chain begins with a spoofed invoice email containing a malicious PDF attachment. The PDF drops a PowerShell cradle that communicates with a typosquatted Microsoft login page (microsofft-login.ru) to harvest credentials. Post-compromise activity includes RDP brute-force attempts from Tor exit node 185.220.101.45 and outbound C2 beaconing blocked by the firewall.

Attribution confidence: 78% — TTPs align with FIN7-style campaigns. Immediate containment recommended.`,
  reviewed: false,
  createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3),
  analystNotes: [
    'Initial triage: finance@ user reported suspicious invoice email at 09:14 UTC',
    'Correlated with existing IOC 185.220.101.45 from Threat Intel module',
  ],
  owner: 'Yashwanth Setty',
  tags: ['phishing', 'fin7', 'credential-harvest', 'finance-target'],
  status: 'in-progress',
}

export const EVIDENCE_ITEMS: EvidenceItem[] = [
  {
    id: 'ev-email',
    type: 'email',
    title: 'Invoice_Q2_Payment.eml',
    subtitle: 'From: accounts-payable@microsofft-billing.ru',
    riskScore: 94,
    threatLevel: 'critical',
    status: 'flagged',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3),
    pinned: true,
    summary: 'Spear-phishing email impersonating accounts payable with urgent payment request.',
    aiSummary: 'AI analysis identifies BEC-style phishing with spoofed sender domain microsofft-billing.ru (typosquat of Microsoft). SPF/DKIM/DMARC all fail. Email body contains social engineering urgency tactics and links to credential harvesting infrastructure.',
    riskExplanation: 'High-confidence phishing email with failed authentication headers, suspicious sender domain registered 3 days ago, and embedded link to known malicious infrastructure.',
    iocs: [
      { type: 'Email', value: 'accounts-payable@microsofft-billing.ru', severity: 'critical' },
      { type: 'Domain', value: 'microsofft-billing.ru', severity: 'critical' },
      { type: 'URL', value: 'http://microsofft-login.ru/secure/auth', severity: 'critical' },
      { type: 'Hash', value: 'a3f9d8c1b2e4567890abcdef12345678', severity: 'high' },
    ],
    mitreTechniques: [
      { id: 'T1566.001', name: 'Spearphishing Attachment', tactic: 'Initial Access' },
      { id: 'T1566.002', name: 'Spearphishing Link', tactic: 'Initial Access' },
      { id: 'T1598.003', name: 'Spearphishing Link', tactic: 'Reconnaissance' },
    ],
    recommendedActions: [
      'Quarantine email across all mailboxes immediately',
      'Block sender domain and URLs at email gateway',
      'Notify affected users and reset credentials if clicked',
    ],
    timeline: [
      { id: 't1', time: '09:14:22', title: 'Email Received', description: 'Delivered to finance@company.com inbox', severity: 'info', source: 'Exchange' },
      { id: 't2', time: '09:14:45', title: 'User Reported', description: 'Employee flagged email as suspicious via report button', severity: 'medium', source: 'User Report' },
      { id: 't3', time: '09:15:10', title: 'Auto-Analysis Triggered', description: 'Cyber Shark email module queued for analysis', severity: 'info', source: 'Cyber Shark' },
    ],
    correlatedIds: ['ev-screenshot', 'ev-document', 'ev-url'],
    fileSize: '24 KB',
  },
  {
    id: 'ev-screenshot',
    type: 'screenshot',
    title: 'microsoft_login_capture.png',
    subtitle: 'Fake Microsoft 365 login page',
    riskScore: 92,
    threatLevel: 'critical',
    status: 'reviewed',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2.5),
    pinned: true,
    summary: 'Pixel-perfect Microsoft login page clone hosted on typosquatted domain.',
    aiSummary: 'Visual analysis confirms brand impersonation of Microsoft 365 login. Form action POSTs credentials to 185.220.101.45/collect.php. Fake SSL padlock indicator detected. URL bar shows homoglyph characters.',
    riskExplanation: 'Credential harvesting page with 97% visual similarity to legitimate Microsoft login. Self-signed certificate, newly registered domain, and C2 server in known malicious IP range.',
    iocs: [
      { type: 'URL', value: 'http://microsofft-login.ru/secure/auth', severity: 'critical' },
      { type: 'IP', value: '185.220.101.45', severity: 'critical' },
      { type: 'Domain', value: 'microsofft-login.ru', severity: 'critical' },
    ],
    mitreTechniques: [
      { id: 'T1566.002', name: 'Spearphishing Link', tactic: 'Initial Access' },
      { id: 'T1056.003', name: 'Web Portal Capture', tactic: 'Collection' },
      { id: 'T1071.001', name: 'Web Protocols C2', tactic: 'C2' },
    ],
    recommendedActions: [
      'Block domain at DNS and web proxy level',
      'Submit URL to Microsoft SmartScreen and Google Safe Browsing',
      'Search proxy logs for other users who visited this URL',
    ],
    timeline: [
      { id: 't1', time: '09:18:00', title: 'Screenshot Uploaded', description: 'Analyst captured phishing page during investigation', severity: 'info', source: 'Analyst' },
      { id: 't2', time: '09:18:30', title: 'Brand Match: 97%', description: 'AI detected Microsoft 365 login impersonation', severity: 'critical', source: 'Cyber Shark AI' },
    ],
    correlatedIds: ['ev-email', 'ev-url'],
    fileSize: '1.2 MB',
  },
  {
    id: 'ev-document',
    type: 'document',
    title: 'Invoice_Q2_2025.pdf',
    subtitle: 'Suspicious PDF with embedded macro',
    riskScore: 87,
    threatLevel: 'high',
    status: 'flagged',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
    pinned: false,
    summary: 'PDF attachment with embedded JavaScript and macro dropper behavior.',
    aiSummary: 'Document contains embedded JavaScript that attempts to download stage2.ps1 from 185.220.101.45. VBA macro analysis reveals AutoOpen trigger with PowerShell DownloadString cradle. File metadata shows creation on attacker-controlled timestamp.',
    riskExplanation: 'Malicious document using double-extension social engineering. Macro decompilation reveals encoded PowerShell with -nop -w hidden -enc flags typical of dropper malware.',
    iocs: [
      { type: 'Hash', value: 'f7c3a891d2e4b5678901234567890abcd', severity: 'high' },
      { type: 'URL', value: 'http://185.220.101.45/stage2.ps1', severity: 'critical' },
      { type: 'File', value: 'stage2.ps1', severity: 'critical' },
    ],
    mitreTechniques: [
      { id: 'T1566.001', name: 'Spearphishing Attachment', tactic: 'Initial Access' },
      { id: 'T1059.001', name: 'PowerShell', tactic: 'Execution' },
      { id: 'T1204.002', name: 'Malicious File', tactic: 'Execution' },
    ],
    recommendedActions: [
      'Isolate endpoint if document was opened',
      'Hunt for stage2.ps1 execution across environment',
      'Block file hash at EDR and email gateway',
    ],
    timeline: [
      { id: 't1', time: '09:14:22', title: 'Attachment Extracted', description: 'PDF extracted from phishing email attachment', severity: 'high', source: 'Email Gateway' },
      { id: 't2', time: '09:20:15', title: 'Macro Detected', description: 'VBA AutoOpen macro with PowerShell cradle identified', severity: 'critical', source: 'Document Analysis' },
    ],
    correlatedIds: ['ev-email', 'ev-url', 'ev-log'],
    fileSize: '342 KB',
  },
  {
    id: 'ev-url',
    type: 'url',
    title: 'microsofft-login.ru/secure',
    subtitle: 'Credential harvesting URL',
    riskScore: 96,
    threatLevel: 'critical',
    status: 'reviewed',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 1.5),
    pinned: true,
    summary: 'Active typosquatting domain with credential harvesting kit.',
    aiSummary: 'URL resolves to 185.220.101.45 (Tor exit node, AbuseIPDB score 100%). Domain registered 72 hours ago via privacy-protected registrar. VirusTotal: 89/94 engines flag as malicious. SSL certificate is self-signed.',
    riskExplanation: 'Critical threat — active phishing infrastructure with high-confidence malicious reputation across all threat feeds.',
    iocs: [
      { type: 'URL', value: 'http://microsofft-login.ru/secure/auth', severity: 'critical' },
      { type: 'IP', value: '185.220.101.45', severity: 'critical' },
      { type: 'Domain', value: 'microsofft-login.ru', severity: 'critical' },
    ],
    mitreTechniques: [
      { id: 'T1566.002', name: 'Spearphishing Link', tactic: 'Initial Access' },
      { id: 'T1071.001', name: 'Web Protocols', tactic: 'C2' },
      { id: 'T1583.001', name: 'Acquire Infrastructure: Domains', tactic: 'Resource Development' },
    ],
    recommendedActions: [
      'Add all IOCs to block lists immediately',
      'Request domain takedown via registrar abuse contact',
      'Monitor DNS for related typosquat variants',
    ],
    timeline: [
      { id: 't1', time: '09:22:00', title: 'URL Submitted', description: 'Extracted from phishing email body link', severity: 'info', source: 'Analyst' },
      { id: 't2', time: '09:22:45', title: 'VirusTotal: 89/94 Detections', description: 'Overwhelming malicious consensus from AV engines', severity: 'critical', source: 'Threat Intel' },
    ],
    correlatedIds: ['ev-email', 'ev-screenshot', 'ev-firewall'],
    fileSize: '—',
  },
  {
    id: 'ev-log',
    type: 'log',
    title: 'windows-security-20250626.evtx',
    subtitle: 'Windows Security Event Log',
    riskScore: 78,
    threatLevel: 'high',
    status: 'analyzing',
    timestamp: new Date(Date.now() - 1000 * 60 * 45),
    pinned: false,
    summary: '247 failed RDP login attempts followed by successful authentication.',
    aiSummary: 'Log analysis reveals brute-force pattern: 247 Event ID 4625 (failed logon) from 185.220.101.45 over 12 minutes, followed by Event ID 4624 (successful logon). PowerShell encoded command execution detected 4 minutes post-compromise.',
    riskExplanation: 'Classic brute-force-to-compromise pattern. Successful login after sustained attack suggests weak password or credential reuse from phishing campaign.',
    iocs: [
      { type: 'IP', value: '185.220.101.45', severity: 'critical' },
      { type: 'User', value: 'FINANCE-WS01\\jsmith', severity: 'high' },
      { type: 'Process', value: 'powershell.exe -enc JABj...', severity: 'critical' },
    ],
    mitreTechniques: [
      { id: 'T1110.001', name: 'Password Guessing', tactic: 'Credential Access' },
      { id: 'T1059.001', name: 'PowerShell', tactic: 'Execution' },
      { id: 'T1021.001', name: 'Remote Desktop Protocol', tactic: 'Lateral Movement' },
    ],
    recommendedActions: [
      'Disable compromised account jsmith immediately',
      'Isolate FINANCE-WS01 from network',
      'Collect forensic image before remediation',
    ],
    timeline: [
      { id: 't1', time: '10:45:00', title: 'Brute Force Begins', description: '247 failed RDP attempts from 185.220.101.45', severity: 'high', source: 'Event ID 4625' },
      { id: 't2', time: '10:57:22', title: 'Successful Login', description: 'jsmith authenticated via RDP from attacker IP', severity: 'critical', source: 'Event ID 4624' },
      { id: 't3', time: '11:01:08', title: 'PowerShell Execution', description: 'Encoded PowerShell command detected', severity: 'critical', source: 'Event ID 4103' },
    ],
    correlatedIds: ['ev-url', 'ev-firewall', 'ev-document'],
    fileSize: '4.8 MB',
  },
  {
    id: 'ev-firewall',
    type: 'firewall',
    title: 'fw-edge-01_20250626.log',
    subtitle: 'Perimeter firewall log export',
    riskScore: 82,
    threatLevel: 'high',
    status: 'reviewed',
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    pinned: false,
    summary: 'Outbound C2 beaconing to 185.220.101.45 blocked by firewall.',
    aiSummary: 'Firewall logs show 14 blocked outbound connections from FINANCE-WS01 (10.0.4.22) to 185.220.101.45:443 over 8-minute window. Traffic pattern consistent with HTTPS C2 beaconing. Additional connections to 45.33.32.156 blocked (same campaign infrastructure).',
    riskExplanation: 'Post-compromise C2 activity detected and blocked at perimeter. Internal host FINANCE-WS01 is confirmed compromised and attempting external communication.',
    iocs: [
      { type: 'IP', value: '185.220.101.45', severity: 'critical' },
      { type: 'IP', value: '45.33.32.156', severity: 'high' },
      { type: 'Host', value: 'FINANCE-WS01 (10.0.4.22)', severity: 'critical' },
    ],
    mitreTechniques: [
      { id: 'T1071.001', name: 'Web Protocols C2', tactic: 'C2' },
      { id: 'T1573', name: 'Encrypted Channel', tactic: 'C2' },
      { id: 'T1041', name: 'Exfiltration Over C2', tactic: 'Exfiltration' },
    ],
    recommendedActions: [
      'Confirm FINANCE-WS01 isolation — verify no bypass routes',
      'Block 45.33.32.156 at perimeter (secondary C2)',
      'Review firewall rules for any allowed exceptions to attacker IPs',
    ],
    timeline: [
      { id: 't1', time: '11:02:15', title: 'C2 Blocked', description: 'First outbound block to 185.220.101.45:443', severity: 'critical', source: 'Firewall' },
      { id: 't2', time: '11:10:44', title: '14 Blocks Total', description: 'Persistent beaconing attempts over 8 minutes', severity: 'high', source: 'Firewall' },
    ],
    correlatedIds: ['ev-log', 'ev-url'],
    fileSize: '12 MB',
  },
]

export const EVIDENCE_TYPE_CONFIG: Record<EvidenceType, { label: string; icon: string; color: string }> = {
  email: { label: 'Email', icon: '📧', color: 'text-purple-400' },
  screenshot: { label: 'Screenshot', icon: '📸', color: 'text-cyan-400' },
  document: { label: 'Document', icon: '📄', color: 'text-orange-400' },
  url: { label: 'URL', icon: '🔗', color: 'text-blue-400' },
  log: { label: 'Log', icon: '📋', color: 'text-yellow-400' },
  firewall: { label: 'Firewall', icon: '🛡️', color: 'text-emerald-400' },
}
