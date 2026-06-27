export interface OpenAIConfig {
  model: string
  temperature: number
  topP: number
  maxTokens: number
  timeoutMs: number
  embeddingsEnabled: boolean
  embedModel: string
}

export function loadEnvFile(envPath: string): void {
  try {
    const fs = require('fs') as typeof import('fs')
    if (!fs.existsSync(envPath)) return

    const text = fs.readFileSync(envPath, 'utf-8')
    for (const line of text.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq <= 0) continue
      const key = trimmed.slice(0, eq).trim()
      let value = trimmed.slice(eq + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"'))
        || (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      if (!(key in process.env)) {
        process.env[key] = value
      }
    }
  } catch {
    /* ignore corrupt env files */
  }
}

export function getOpenAIConfig(): OpenAIConfig {
  return {
    model: process.env.OPENAI_MODEL ?? 'gpt-4o',
    temperature: Number(process.env.OPENAI_TEMPERATURE ?? '0.7'),
    topP: Number(process.env.OPENAI_TOP_P ?? '0.9'),
    maxTokens: Number(process.env.OPENAI_MAX_TOKENS ?? '2048'),
    timeoutMs: Number(process.env.OPENAI_TIMEOUT ?? '30000'),
    embeddingsEnabled: process.env.ENABLE_OPENAI_EMBEDDINGS !== 'false',
    embedModel: process.env.OPENAI_EMBED_MODEL ?? 'text-embedding-3-small',
  }
}
