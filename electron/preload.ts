import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  platform: process.platform,
  versions: {
    node: process.versions.node,
    chrome: process.versions.chrome,
    electron: process.versions.electron,
  },
  isElectron: true as const,
  secrets: {
    get: (integrationId: string): Promise<string | null> =>
      ipcRenderer.invoke('secrets:get', integrationId),
    set: (integrationId: string, value: string): Promise<boolean> =>
      ipcRenderer.invoke('secrets:set', integrationId, value),
    delete: (integrationId: string): Promise<boolean> =>
      ipcRenderer.invoke('secrets:delete', integrationId),
    list: (): Promise<string[]> => ipcRenderer.invoke('secrets:list'),
    isEncryptionAvailable: (): Promise<boolean> => ipcRenderer.invoke('secrets:isAvailable'),
  },
  integrations: {
    queryProvider: (
      providerId: string,
      url: string,
    ): Promise<{ ok: boolean; data?: unknown; error?: string; statusCode?: number }> =>
      ipcRenderer.invoke('integrations:query-provider', { providerId, url }),
    queryIoc: (
      providerId: string,
      iocType: 'url' | 'domain' | 'ip' | 'hash',
      value: string,
    ): Promise<{ ok: boolean; data?: unknown; error?: string; statusCode?: number }> =>
      ipcRenderer.invoke('integrations:query-ioc', { providerId, iocType, value }),
  },
  ai: {
    getConfig: (): Promise<{
      model: string
      temperature: number
      topP: number
      maxTokens: number
      timeoutMs: number
      embeddingsEnabled: boolean
      embedModel: string
      configured: boolean
    }> => ipcRenderer.invoke('ai:get-config'),
    isConfigured: (): Promise<boolean> => ipcRenderer.invoke('ai:is-configured'),
    testConnection: (): Promise<{ ok: boolean; error?: string; data?: unknown }> =>
      ipcRenderer.invoke('ai:test-connection'),
    chat: (payload: {
      systemPrompt?: string
      messages: Array<{ role: 'user' | 'assistant'; content: string }>
    }): Promise<{ ok: boolean; content?: string; model?: string; error?: string }> =>
      ipcRenderer.invoke('ai:chat', payload),
    embed: (payload: {
      input: string | string[]
    }): Promise<{ ok: boolean; embeddings?: number[][]; model?: string; error?: string }> =>
      ipcRenderer.invoke('ai:embed', payload),
  },
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

export type ElectronAPI = typeof electronAPI
