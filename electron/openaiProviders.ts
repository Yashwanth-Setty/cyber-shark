import path from 'path'
import type { OpenAIConfig } from './openaiConfig'

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getOpenAIConfig } = require(path.join(__dirname, 'openaiConfig.cjs')) as typeof import('./openaiConfig')

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface ChatRequest {
  systemPrompt?: string
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
}

export interface AIResult<T = unknown> {
  ok: boolean
  data?: T
  error?: string
  statusCode?: number
}

async function openaiFetch(
  apiKey: string,
  path: string,
  body: unknown,
  timeoutMs: number,
): Promise<{ ok: boolean; statusCode: number; data: unknown; error?: string }> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(`https://api.openai.com/v1${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    const text = await res.text()
    let data: unknown = {}
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      data = { raw: text }
    }

    if (!res.ok) {
      const errMsg =
        typeof data === 'object'
        && data !== null
        && 'error' in data
        && typeof (data as { error?: { message?: string } }).error?.message === 'string'
          ? (data as { error: { message: string } }).error.message
          : `OpenAI HTTP ${res.status}`

      return { ok: false, statusCode: res.status, data, error: errMsg }
    }

    return { ok: true, statusCode: res.status, data }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'OpenAI request failed'
    return { ok: false, statusCode: 0, data: {}, error: message }
  } finally {
    clearTimeout(timer)
  }
}

export async function testOpenAIConnection(
  apiKey: string,
  config: OpenAIConfig = getOpenAIConfig(),
): Promise<AIResult<{ model: string }>> {
  const result = await openaiFetch(
    apiKey,
    '/chat/completions',
    {
      model: config.model,
      messages: [{ role: 'user', content: 'Reply with OK only.' }],
      max_tokens: 5,
      temperature: 0,
    },
    Math.min(config.timeoutMs, 15000),
  )

  if (!result.ok) {
    return { ok: false, error: result.error, statusCode: result.statusCode }
  }

  return { ok: true, data: { model: config.model }, statusCode: result.statusCode }
}

export async function chatCompletion(
  apiKey: string,
  request: ChatRequest,
  config: OpenAIConfig = getOpenAIConfig(),
): Promise<AIResult<{ content: string; model: string }>> {
  const messages: ChatMessage[] = []

  if (request.systemPrompt?.trim()) {
    messages.push({ role: 'system', content: request.systemPrompt.trim() })
  }

  for (const msg of request.messages) {
    messages.push({ role: msg.role, content: msg.content })
  }

  const result = await openaiFetch(
    apiKey,
    '/chat/completions',
    {
      model: config.model,
      messages,
      temperature: config.temperature,
      top_p: config.topP,
      max_tokens: config.maxTokens,
    },
    config.timeoutMs,
  )

  if (!result.ok) {
    return { ok: false, error: result.error, statusCode: result.statusCode }
  }

  const payload = result.data as {
    choices?: Array<{ message?: { content?: string } }>
    model?: string
  }

  const content = payload.choices?.[0]?.message?.content?.trim()
  if (!content) {
    return { ok: false, error: 'OpenAI returned an empty response.' }
  }

  return {
    ok: true,
    data: { content, model: payload.model ?? config.model },
    statusCode: result.statusCode,
  }
}

export async function createEmbeddings(
  apiKey: string,
  input: string | string[],
  config: OpenAIConfig = getOpenAIConfig(),
): Promise<AIResult<{ embeddings: number[][]; model: string }>> {
  if (!config.embeddingsEnabled) {
    return { ok: false, error: 'OpenAI embeddings are disabled (ENABLE_OPENAI_EMBEDDINGS=false).' }
  }

  const result = await openaiFetch(
    apiKey,
    '/embeddings',
    {
      model: config.embedModel,
      input,
    },
    config.timeoutMs,
  )

  if (!result.ok) {
    return { ok: false, error: result.error, statusCode: result.statusCode }
  }

  const payload = result.data as {
    data?: Array<{ embedding?: number[] }>
    model?: string
  }

  const embeddings = (payload.data ?? [])
    .map((row) => row.embedding)
    .filter((row): row is number[] => Array.isArray(row))

  if (!embeddings.length) {
    return { ok: false, error: 'OpenAI returned no embeddings.' }
  }

  return {
    ok: true,
    data: { embeddings, model: payload.model ?? config.embedModel },
    statusCode: result.statusCode,
  }
}
