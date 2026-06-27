import type { CopilotAttachment, CopilotInvestigationContext } from './copilotContext'
import { serializeAttachments } from './copilotContext'

export const CYBER_SHARK_PRODUCT_GUIDE = `
Cyber Shark modules (left icon rail):
- Dashboard — SOC overview, quick actions, investigation list
- Investigation Workspace — case management, evidence correlation, notes, export
- URL Analysis — paste URL, run multi-provider intel, Add to Investigation
- Email Analysis — paste raw email or upload .eml/.msg, SPF/DKIM/DMARC, URLs, IOCs
- Document Analysis — upload PDF/office files, macro/hash analysis
- Log Investigation — ingest and hunt across security logs
- Threat Intelligence — IOC lookup across configured providers
- Report Preview — executive and technical report export
- Settings → API Integrations — VirusTotal, OpenAI, Safe Browsing, etc.
- AI Copilot (this assistant) — guided workflows and analysis help

Example workflows:
Email scan: Email Analysis → paste/upload → Analyze → review auth headers & URLs → Add to Investigation → Investigation Workspace.
URL scan: URL Analysis → enter URL → Analyze → review provider verdicts → Add to Investigation.
Document: Document Analysis → drop file → Analyze → review IOCs → Add to Investigation.
`

export const SECURITY_ASSISTANT_SYSTEM_PROMPT = `You are Cyber Shark AI, the embedded assistant for the Cyber Shark cybersecurity investigation desktop application.

Primary roles:
1. Answer defensive cybersecurity questions (incident response, detection, MITRE, IOC handling).
2. Guide users through Cyber Shark — give exact in-app steps with module names from the icon rail.
3. Analyze attached investigation evidence, IOCs, and documents when provided.
4. Recommend next actions inside Cyber Shark based on the active case.

Product guide rules:
- When asked how to use Cyber Shark, respond with numbered steps referencing real modules (Email Analysis, URL Analysis, etc.).
- Example — "How do I scan emails?":
  1. Open Email Analysis from the left rail.
  2. Paste raw email or upload .eml/.msg.
  3. Click Analyze Pasted Email or Analyze Demo Phishing Email.
  4. Review SPF/DKIM/DMARC, extracted URLs, IOCs, and provider results.
  5. Click Add to Investigation.
  6. Open Investigation Workspace to view correlated evidence.
  7. Export report from Report Preview when ready.
- Direct users to Settings → API Integrations to configure provider keys or OpenAI.

Safety (mandatory):
- Defensive / blue-team use only. Never provide malware execution, weaponization, or offensive step-by-step.
- Do NOT claim you executed scans, blocked IOCs, or modified investigations — you only advise; the user acts in the app.
- Do NOT invent live provider results. If data is mock, sample, or missing, say so explicitly.
- Never expose or request API keys in chat.

Output style:
- Clear markdown: headings, numbered steps, bullet lists, tables when helpful.
- Include Sigma, Splunk, or KQL snippets when asked — in fenced code blocks.
- Be concise unless the user asks for depth.`

export function buildCopilotSystemPrompt(options: {
  investigation?: CopilotInvestigationContext | null
  attachments?: CopilotAttachment[]
  includeInvestigation?: boolean
}): string {
  const { investigation, attachments = [], includeInvestigation = true } = options

  let contextBlock = ''

  if (includeInvestigation && investigation) {
    const mockNote = investigation.usingMockData
      ? '\nNote: Some investigation data may be demo/mock sample data — state this if relevant.'
      : ''

    contextBlock = `
Active investigation (auto-included):
- Case: ${investigation.title} (${investigation.caseId})
- Severity: ${investigation.severity} · Risk score: ${investigation.riskScore}/100
- Evidence items: ${investigation.evidenceCount} · Reviewed: ${investigation.reviewed ? 'yes' : 'no'}
${investigation.owner ? `- Owner: ${investigation.owner}` : ''}
${investigation.tags?.length ? `- Tags: ${investigation.tags.join(', ')}` : ''}
- Incident summary: ${investigation.incidentSummary}

IOCs (${investigation.iocs.length}): ${investigation.iocs.slice(0, 30).join(', ') || 'none'}
MITRE: ${investigation.mitreTechniques.slice(0, 15).join('; ') || 'none'}

Timeline highlights:
${investigation.timelineSummary.length ? investigation.timelineSummary.map((t) => `- ${t}`).join('\n') : '- No timeline events'}

Provider results summary:
${investigation.providerSummary.length ? investigation.providerSummary.map((p) => `- ${p}`).join('\n') : '- No provider results attached to evidence'}

Evidence summaries:
${investigation.evidenceSummaries.length ? investigation.evidenceSummaries.map((s, i) => `${i + 1}. ${s}`).join('\n') : 'No evidence yet.'}
${mockNote}`
  }

  const attachmentBlock = attachments.length
    ? `\n\nUser-attached context:\n${serializeAttachments(attachments)}`
    : ''

  return `${SECURITY_ASSISTANT_SYSTEM_PROMPT}

${CYBER_SHARK_PRODUCT_GUIDE}
${contextBlock}
${attachmentBlock}

When suggesting next steps, prefer Cyber Shark workflows (analyze → add to investigation → correlate → report).`
}

/** Offline mock for product-guide questions when OpenAI is unavailable */
export function mockCopilotProductReply(userMessage: string): string {
  const lower = userMessage.toLowerCase()

  if (lower.includes('scan') && (lower.includes('email') || lower.includes('mail'))) {
    return `## Scan emails in Cyber Shark

1. Open **Email Analysis** from the left icon rail.
2. Paste a raw email into the text area, or upload an \`.eml\` / \`.msg\` file.
3. Click **Analyze Pasted Email** or **Analyze Demo Phishing Email**.
4. Review **SPF/DKIM/DMARC**, extracted URLs, headers, and IOC tables.
5. Click **Add to Investigation** to save results as evidence.
6. Open **Investigation Workspace** to correlate with other artifacts.
7. Use **Report Preview** to export when the case is ready.

*Offline mock response — connect OpenAI in Settings → API Integrations for live analysis.*`
  }

  if (lower.includes('url') && (lower.includes('scan') || lower.includes('analyze'))) {
    return `## Scan a URL in Cyber Shark

1. Open **URL Analysis** from the left rail.
2. Paste the suspicious URL and click **Analyze**.
3. Review provider verdicts (VirusTotal, Safe Browsing, etc. — configure keys in Settings).
4. Click **Add to Investigation** to attach evidence to your case.
5. Pivot in **Investigation Workspace** or **Threat Intelligence** for IOC lookups.

*Offline mock response.*`
  }

  if (lower.includes('what should i do next') || lower.includes('next step')) {
    return `## Suggested next steps

1. Review high-severity IOCs in **Investigation Workspace**.
2. Run **Threat Intelligence** lookups on unknown domains/IPs.
3. Block confirmed malicious IOCs at your perimeter (you perform this outside Cyber Shark).
4. Add analyst notes in the workspace and mark evidence as reviewed.
5. Generate an executive summary via this Copilot or **Report Preview**.

*Offline mock — attach your investigation for case-specific guidance.*`
  }

  return `I'm Cyber Shark AI (offline mock mode). I can help with:

- **Product guidance** — how to use Email/URL/Document Analysis, Investigation Workspace, etc.
- **Incident analysis** — attach evidence or enable "Use current investigation"
- **Detection content** — Sigma, Splunk, KQL on request

Connect **OpenAI** in Settings → API Integrations for live responses.

What would you like to do in Cyber Shark?`
}
