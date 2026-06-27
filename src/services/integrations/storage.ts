import type { IntegrationId } from '@/config/integrations'

const STORAGE_PREFIX = 'cs-integration-secret:'

export interface SecretsStorageAdapter {
  get(integrationId: IntegrationId): Promise<string | null>
  set(integrationId: IntegrationId, value: string): Promise<void>
  remove(integrationId: IntegrationId): Promise<void>
  listConfigured(): Promise<IntegrationId[]>
  isSecure(): boolean
}

function isElectronSecretsAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.electronAPI?.secrets)
}

const localStorageAdapter: SecretsStorageAdapter = {
  async get(integrationId) {
    try {
      return localStorage.getItem(`${STORAGE_PREFIX}${integrationId}`)
    } catch {
      return null
    }
  },

  async set(integrationId, value) {
    try {
      if (value.trim()) {
        localStorage.setItem(`${STORAGE_PREFIX}${integrationId}`, value.trim())
      } else {
        localStorage.removeItem(`${STORAGE_PREFIX}${integrationId}`)
      }
    } catch {
      /* noop */
    }
  },

  async remove(integrationId) {
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${integrationId}`)
    } catch {
      /* noop */
    }
  },

  async listConfigured() {
    const ids: IntegrationId[] = []
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key?.startsWith(STORAGE_PREFIX)) {
          ids.push(key.slice(STORAGE_PREFIX.length) as IntegrationId)
        }
      }
    } catch {
      /* noop */
    }
    return ids
  },

  isSecure() {
    return false
  },
}

const electronSecretsAdapter: SecretsStorageAdapter = {
  async get(integrationId) {
    return window.electronAPI!.secrets!.get(integrationId)
  },

  async set(integrationId, value) {
    await window.electronAPI!.secrets!.set(integrationId, value)
  },

  async remove(integrationId) {
    await window.electronAPI!.secrets!.delete(integrationId)
  },

  async listConfigured() {
    return window.electronAPI!.secrets!.list() as Promise<IntegrationId[]>
  },

  isSecure() {
    return true
  },
}

function getAdapter(): SecretsStorageAdapter {
  if (isElectronSecretsAvailable()) {
    return electronSecretsAdapter
  }
  return localStorageAdapter
}

/** Secure API key storage — Electron OS keychain when available, localStorage in web dev only. */
export const secretsStorage: SecretsStorageAdapter = {
  get: (id) => getAdapter().get(id),
  set: (id, value) => getAdapter().set(id, value),
  remove: (id) => getAdapter().remove(id),
  listConfigured: () => getAdapter().listConfigured(),
  isSecure: () => getAdapter().isSecure(),
}
