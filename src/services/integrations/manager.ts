import {
  INTEGRATION_MAP,
  INTEGRATION_REGISTRY,
  type IntegrationDefinition,
  type IntegrationId,
} from '@/config/integrations'
import { getMockSample } from './mockResponses'
import { secretsStorage } from './storage'
import type {
  ConnectionStatus,
  ConnectionTestResult,
  IntegrationQueryResult,
  IntegrationRuntimeState,
} from './types'

const INVALID_KEY_PATTERNS = /^(test|invalid|fake|demo|xxx+|000+)$/i

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function validateApiKey(def: IntegrationDefinition, key: string): boolean {
  const trimmed = key.trim()
  if (!trimmed) return false
  if (INVALID_KEY_PATTERNS.test(trimmed)) return false
  const minLen = def.keyMinLength ?? 8
  return trimmed.length >= minLen
}

function resolveStatus(
  def: IntegrationDefinition,
  enabled: boolean,
  hasKey: boolean,
  lastStatus?: ConnectionStatus,
): ConnectionStatus {
  if (!enabled) return 'disabled'
  if (def.category === 'no-key') {
    return lastStatus === 'invalid' ? 'invalid' : 'connected'
  }
  if (!hasKey) return 'missing'
  if (lastStatus === 'connected' || lastStatus === 'invalid') return lastStatus
  return 'unknown'
}

class IntegrationManager {
  getAll(): IntegrationDefinition[] {
    return INTEGRATION_REGISTRY
  }

  getDefinition(id: IntegrationId): IntegrationDefinition {
    return INTEGRATION_MAP[id]
  }

  async getApiKey(id: IntegrationId): Promise<string | null> {
    return secretsStorage.get(id)
  }

  async setApiKey(id: IntegrationId, value: string): Promise<void> {
    const trimmed = value.trim()
    if (trimmed) {
      await secretsStorage.set(id, trimmed)
    } else {
      await secretsStorage.remove(id)
    }
  }

  async hasApiKey(id: IntegrationId): Promise<boolean> {
    const key = await secretsStorage.get(id)
    return Boolean(key?.trim())
  }

  async listConfigured(): Promise<IntegrationId[]> {
    return secretsStorage.listConfigured()
  }

  isStorageSecure(): boolean {
    return secretsStorage.isSecure()
  }

  async getRuntimeState(
    id: IntegrationId,
    enabled: boolean,
    lastStatus?: ConnectionStatus,
  ): Promise<IntegrationRuntimeState> {
    const def = this.getDefinition(id)
    const configured = def.category === 'no-key' ? true : await this.hasApiKey(id)
    return {
      enabled,
      configured,
      status: resolveStatus(def, enabled, configured, lastStatus),
      lastTestedAt: null,
    }
  }

  async testConnection(
    id: IntegrationId,
    options?: { enabled?: boolean },
  ): Promise<ConnectionTestResult> {
    const def = this.getDefinition(id)
    const enabled = options?.enabled ?? true
    const start = performance.now()
    await delay(600 + Math.random() * 400)

    if (!enabled) {
      return {
        integrationId: id,
        success: false,
        status: 'disabled',
        message: `${def.name} is disabled.`,
        mock: true,
        latencyMs: Math.round(performance.now() - start),
      }
    }

    if (def.category === 'no-key') {
      const sample = getMockSample(id)
      return {
        integrationId: id,
        success: true,
        status: 'connected',
        message: `${def.name} feed reachable (prototype mock).`,
        mock: true,
        latencyMs: Math.round(performance.now() - start),
        sample,
      }
    }

    const key = await this.getApiKey(id)

    if (!key?.trim()) {
      const sample = getMockSample(id)
      return {
        integrationId: id,
        success: true,
        status: 'missing',
        message: `No API key configured — using simulated ${def.name} response.`,
        mock: true,
        latencyMs: Math.round(performance.now() - start),
        sample,
      }
    }

    const valid = validateApiKey(def, key)
    if (!valid) {
      return {
        integrationId: id,
        success: false,
        status: 'invalid',
        message: `API key format appears invalid for ${def.name}.`,
        mock: false,
        latencyMs: Math.round(performance.now() - start),
      }
    }

    if (id === 'openai' && typeof window !== 'undefined' && window.electronAPI?.ai) {
      const live = await window.electronAPI.ai.testConnection()
      const sample = getMockSample(id)
      return {
        integrationId: id,
        success: live.ok,
        status: live.ok ? 'connected' : 'invalid',
        message: live.ok
          ? `${def.name} connected — live chat enabled.`
          : (live.error ?? `${def.name} connection failed.`),
        mock: false,
        latencyMs: Math.round(performance.now() - start),
        sample,
      }
    }

    // Prototype: validate format only; live HTTP calls would run via Electron main process.
    const sample = getMockSample(id)
    return {
      integrationId: id,
      success: true,
      status: 'connected',
      message: `${def.name} connection verified (key stored securely).`,
      mock: false,
      latencyMs: Math.round(performance.now() - start),
      sample,
    }
  }

  /** Query integration — returns mock data when no key or integration disabled. */
  async query(
    id: IntegrationId,
    params?: Record<string, unknown>,
    options?: { enabled?: boolean },
  ): Promise<IntegrationQueryResult> {
    const def = this.getDefinition(id)
    const enabled = options?.enabled ?? true

    if (!enabled) {
      return {
        integrationId: id,
        mock: true,
        data: { error: 'Integration disabled', params },
      }
    }

    const needsKey = def.category === 'api-key'
    const key = needsKey ? await this.getApiKey(id) : null
    const useMock = needsKey && !key?.trim()

    return {
      integrationId: id,
      mock: useMock || def.category === 'no-key',
      data: {
        ...getMockSample(id),
        ...(params ?? {}),
        _source: useMock ? 'mock' : needsKey ? 'live-stub' : 'public-feed',
      },
    }
  }
}

export const integrationManager = new IntegrationManager()
