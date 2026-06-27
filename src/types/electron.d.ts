export interface ElectronIntegrationsAPI {
  queryProvider: (
    providerId: string,
    url: string,
  ) => Promise<{ ok: boolean; data?: unknown; error?: string; statusCode?: number }>
  queryIoc: (
    providerId: string,
    iocType: 'url' | 'domain' | 'ip' | 'hash',
    value: string,
  ) => Promise<{ ok: boolean; data?: unknown; error?: string; statusCode?: number }>
}

export interface ElectronSecretsAPI {
  get: (integrationId: string) => Promise<string | null>
  set: (integrationId: string, value: string) => Promise<boolean>
  delete: (integrationId: string) => Promise<boolean>
  list: () => Promise<string[]>
  isEncryptionAvailable: () => Promise<boolean>
}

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

export interface ElectronAIAPI {
  getConfig: () => Promise<OpenAIPublicConfig>
  isConfigured: () => Promise<boolean>
  testConnection: () => Promise<{ ok: boolean; error?: string; data?: unknown }>
  chat: (payload: {
    systemPrompt?: string
    messages: Array<{ role: 'user' | 'assistant'; content: string }>
  }) => Promise<{ ok: boolean; content?: string; model?: string; error?: string }>
  embed: (payload: {
    input: string | string[]
  }) => Promise<{ ok: boolean; embeddings?: number[][]; model?: string; error?: string }>
}

export interface ElectronAPI {
  platform: NodeJS.Platform
  versions: {
    node: string
    chrome: string
    electron: string
  }
  isElectron: true
  secrets?: ElectronSecretsAPI
  integrations?: ElectronIntegrationsAPI
  ai?: ElectronAIAPI
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}

export {}
