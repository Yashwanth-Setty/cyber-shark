import type { EvidenceItem, WorkspaceCase } from '@/data/investigationWorkspaceData'

export type CopilotAttachmentKind =
  | 'investigation'
  | 'evidence'
  | 'url-result'
  | 'email-result'
  | 'document-result'
  | 'log-result'
  | 'ioc'
  | 'file'

export interface CopilotAttachment {
  id: string
  kind: CopilotAttachmentKind
  label: string
  /** Serialized context sent to the model */
  content: string
}

export interface CopilotInvestigationContext {
  caseId: string
  title: string
  subtitle: string
  severity: string
  riskScore: number
  evidenceCount: number
  reviewed: boolean
  owner?: string
  tags?: string[]
  incidentSummary: string
  evidenceSummaries: string[]
  iocs: string[]
  mitreTechniques: string[]
  timelineSummary: string[]
  providerSummary: string[]
  analystNotes: string[]
  usingMockData: boolean
}

const MAX_FILE_CHARS = 48_000
const SAFE_FILE_EXT = new Set(['.txt', '.log', '.eml', '.csv', '.json', '.md', '.xml', '.yaml', '.yml'])

function summarizeEvidence(item: EvidenceItem): string {
  const iocList = item.iocs.map((i) => `${i.type}:${i.value}`).join(', ') || 'none'
  const mitre = item.mitreTechniques.map((t) => `${t.id} ${t.name}`).join('; ') || 'none'
  const providers = item.providers?.length
    ? item.providers.map((p) => `${p.providerName}: ${p.status} — ${p.summary}`).join('; ')
    : item.iocEnrichment?.length
      ? `${item.iocEnrichment.length} IOC enrichment result(s)`
      : 'no live provider data attached'

  return [
    `[${item.type.toUpperCase()}] ${item.title}`,
    `Risk: ${item.riskScore}/100 (${item.threatLevel}) · Status: ${item.status}`,
    `Summary: ${item.summary}`,
    `IOCs: ${iocList}`,
    `MITRE: ${mitre}`,
    `Providers: ${providers}`,
  ].join('\n')
}

function evidenceKind(item: EvidenceItem): CopilotAttachmentKind {
  if (item.type === 'url') return 'url-result'
  if (item.type === 'email') return 'email-result'
  if (item.type === 'document') return 'document-result'
  if (item.type === 'log' || item.type === 'firewall') return 'log-result'
  return 'evidence'
}

export function buildInvestigationContext(
  activeCase: WorkspaceCase,
  evidence: EvidenceItem[],
  notes: string[],
  usingMockData: boolean,
): CopilotInvestigationContext {
  const timelineSummary = evidence
    .flatMap((e) => e.timeline.slice(0, 2).map((t) => `${t.time} — ${t.title}: ${t.description}`))
    .slice(0, 12)

  const providerSummary = evidence.flatMap((e) =>
    (e.providers ?? []).map((p) => `${e.title}: ${p.providerName} → ${p.status} (${p.summary})`),
  ).slice(0, 20)

  return {
    caseId: activeCase.caseId,
    title: activeCase.title,
    subtitle: activeCase.subtitle,
    severity: activeCase.threatLevel,
    riskScore: activeCase.overallRiskScore,
    evidenceCount: evidence.length,
    reviewed: activeCase.reviewed,
    owner: activeCase.owner,
    tags: activeCase.tags,
    incidentSummary: activeCase.incidentSummary,
    evidenceSummaries: evidence.map((e) => e.summary),
    iocs: [...new Set(evidence.flatMap((e) => e.iocs.map((i) => i.value)))],
    mitreTechniques: [
      ...new Set(evidence.flatMap((e) => e.mitreTechniques.map((t) => `${t.id} ${t.name}`))),
    ],
    timelineSummary,
    providerSummary,
    analystNotes: notes,
    usingMockData,
  }
}

export function buildInvestigationAttachment(
  activeCase: WorkspaceCase,
  evidence: EvidenceItem[],
  notes: string[],
): CopilotAttachment {
  const ctx = buildInvestigationContext(activeCase, evidence, notes, false)
  return {
    id: `inv-${activeCase.caseId}`,
    kind: 'investigation',
    label: `${activeCase.caseId} — ${activeCase.title}`,
    content: [
      `Investigation: ${ctx.title} (${ctx.caseId})`,
      `Severity: ${ctx.severity} · Risk: ${ctx.riskScore}/100 · Evidence items: ${ctx.evidenceCount}`,
      `Summary: ${ctx.incidentSummary}`,
      `Evidence:\n${evidence.map((e, i) => `${i + 1}. ${summarizeEvidence(e)}`).join('\n\n')}`,
      ctx.analystNotes.length ? `Analyst notes:\n${ctx.analystNotes.join('\n')}` : '',
    ].filter(Boolean).join('\n\n'),
  }
}

export function buildEvidenceAttachment(item: EvidenceItem): CopilotAttachment {
  return {
    id: `ev-${item.id}`,
    kind: evidenceKind(item),
    label: item.title,
    content: summarizeEvidence(item),
  }
}

export function buildIocAttachment(values: string[], sourceLabel: string): CopilotAttachment {
  return {
    id: `ioc-${values.join('-').slice(0, 40)}`,
    kind: 'ioc',
    label: `${values.length} IOC${values.length === 1 ? '' : 's'} (${sourceLabel})`,
    content: `Indicators to analyze (defensive review only):\n${values.map((v) => `- ${v}`).join('\n')}`,
  }
}

export async function buildFileAttachment(file: File): Promise<CopilotAttachment | null> {
  const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase() : ''
  if (!SAFE_FILE_EXT.has(ext)) return null
  if (file.size > MAX_FILE_CHARS) return null

  const text = await file.text()
  const clipped = text.slice(0, MAX_FILE_CHARS)
  return {
    id: `file-${file.name}-${Date.now()}`,
    kind: 'file',
    label: file.name,
    content: `Uploaded file: ${file.name} (${file.size} bytes)\n\n${clipped}`,
  }
}

export function serializeAttachments(attachments: CopilotAttachment[]): string {
  if (!attachments.length) return ''
  return attachments.map((a, i) => `### Attachment ${i + 1}: ${a.label}\n${a.content}`).join('\n\n')
}
