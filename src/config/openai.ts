/** Public OpenAI settings exposed from the Electron main process (no secrets). */
export interface OpenAIPublicConfig {
  model: string
  temperature: number
  topP: number
  maxTokens: number
  timeoutMs: number
  embeddingsEnabled: boolean
  embedModel: string
  configured: boolean
}

export const OPENAI_DEFAULTS: OpenAIPublicConfig = {
  model: 'gpt-4o',
  temperature: 0.7,
  topP: 0.9,
  maxTokens: 2048,
  timeoutMs: 30000,
  embeddingsEnabled: true,
  embedModel: 'text-embedding-3-small',
  configured: false,
}
