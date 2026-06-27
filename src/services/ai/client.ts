import { OPENAI_DEFAULTS, type OpenAIPublicConfig } from '@/config/openai'
import { CHAT_RESPONSES } from '@/data/mockData'
import { integrationManager } from '@/services/integrations/manager'
import type { CopilotAttachment, CopilotInvestigationContext } from './copilotContext'
import {
  buildCopilotSystemPrompt,
  mockCopilotProductReply,
  SECURITY_ASSISTANT_SYSTEM_PROMPT,
} from './prompts'

export interface AIMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatResponse {
  content: string
  mock: boolean
  model?: string
  error?: string
}

function mockSecurityAssistantReply(userMessage: string): string {
  const lower = userMessage.toLowerCase()
  if (lower.includes('ransomware') || lower.includes('encrypt')) return CHAT_RESPONSES.ransomware
  if (lower.includes('mitre') || lower.includes('att&ck')) return CHAT_RESPONSES.mitre
  if (lower.includes('yara')) return CHAT_RESPONSES.yara
  if (lower.includes('sigma')) return CHAT_RESPONSES.sigma
  if (lower.includes('splunk') || lower.includes('spl')) return CHAT_RESPONSES.splunk
  if (lower.includes('kql') || lower.includes('sentinel')) return CHAT_RESPONSES.kql
  return CHAT_RESPONSES.default
}

export async function getOpenAIConfig(): Promise<OpenAIPublicConfig> {
  if (window.electronAPI?.ai?.getConfig) {
    return window.electronAPI.ai.getConfig()
  }
  const configured = await integrationManager.hasApiKey('openai')
  return { ...OPENAI_DEFAULTS, configured }
}

export async function isOpenAIConfigured(): Promise<boolean> {
  const config = await getOpenAIConfig()
  return config.configured
}

export async function testOpenAIConnection(): Promise<{ ok: boolean; message: string }> {
  if (!window.electronAPI?.ai?.testConnection) {
    const hasKey = await integrationManager.hasApiKey('openai')
    return {
      ok: hasKey,
      message: hasKey
        ? 'API key stored — run in Electron for live connection test.'
        : 'No OpenAI API key configured.',
    }
  }
  const result = await window.electronAPI.ai.testConnection()
  return { ok: result.ok, message: result.ok ? 'OpenAI connected.' : (result.error ?? 'Connection failed.') }
}

export async function chatWithOpenAI(
  messages: AIMessage[],
  systemPrompt: string = SECURITY_ASSISTANT_SYSTEM_PROMPT,
  mockFallback?: (msg: string) => string,
): Promise<ChatResponse> {
  const lastUser = messages.filter((m) => m.role === 'user').at(-1)?.content ?? ''
  const fallback = mockFallback ?? mockSecurityAssistantReply

  if (window.electronAPI?.ai?.chat) {
    const result = await window.electronAPI.ai.chat({ messages, systemPrompt })
    if (result.ok && result.content) {
      return { content: result.content, mock: false, model: result.model }
    }
    return {
      content: `**OpenAI error:** ${result.error ?? 'Request failed.'}\n\n${fallback(lastUser)}`,
      mock: true,
      error: result.error,
    }
  }

  const hasKey = await integrationManager.hasApiKey('openai')
  if (!hasKey) {
    return { content: fallback(lastUser), mock: true }
  }

  return {
    content: `OpenAI requires the Cyber Shark desktop app (Electron).\n\n${fallback(lastUser)}`,
    mock: true,
  }
}

export interface ChatCopilotOptions {
  investigation?: CopilotInvestigationContext | null
  attachments?: CopilotAttachment[]
  includeInvestigation?: boolean
}

export async function chatCopilot(
  userMessage: string,
  history: AIMessage[],
  options: ChatCopilotOptions = {},
): Promise<ChatResponse> {
  const systemPrompt = buildCopilotSystemPrompt({
    investigation: options.investigation,
    attachments: options.attachments,
    includeInvestigation: options.includeInvestigation ?? true,
  })

  let userContent = userMessage
  if (options.attachments?.length) {
    userContent = `${userMessage}\n\n[User attached ${options.attachments.length} context item(s) for this message.]`
  }

  return chatWithOpenAI(
    [...history, { role: 'user', content: userContent }],
    systemPrompt,
    mockCopilotProductReply,
  )
}

export async function embedTexts(texts: string[]): Promise<number[][] | null> {
  if (!window.electronAPI?.ai?.embed || !texts.length) return null

  const config = await getOpenAIConfig()
  if (!config.embeddingsEnabled) return null

  const result = await window.electronAPI.ai.embed({ input: texts })
  if (!result.ok || !result.embeddings?.length) return null
  return result.embeddings
}
