import { create } from 'zustand'
import { INTEGRATION_REGISTRY, type IntegrationId } from '@/config/integrations'
import { integrationManager, type ConnectionStatus } from '@/services/integrations'

const STORAGE_KEY = 'cs-integrations-state'

interface PersistedIntegrationsState {
  enabled: Partial<Record<IntegrationId, boolean>>
  status: Partial<Record<IntegrationId, ConnectionStatus>>
  lastTestedAt: Partial<Record<IntegrationId, string | null>>
}

function defaultEnabled(): Record<IntegrationId, boolean> {
  return Object.fromEntries(
    INTEGRATION_REGISTRY.map((i) => [i.id, true]),
  ) as Record<IntegrationId, boolean>
}

function defaultStatus(): Record<IntegrationId, ConnectionStatus> {
  return Object.fromEntries(
    INTEGRATION_REGISTRY.map((i) => [
      i.id,
      i.category === 'no-key' ? 'connected' : 'missing',
    ]),
  ) as Record<IntegrationId, ConnectionStatus>
}

function loadPersisted(): PersistedIntegrationsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as PersistedIntegrationsState
  } catch {
    /* noop */
  }
  return { enabled: {}, status: {}, lastTestedAt: {} }
}

function savePersisted(state: PersistedIntegrationsState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* noop */
  }
}

const persisted = loadPersisted()

interface IntegrationsStore {
  enabled: Record<IntegrationId, boolean>
  status: Record<IntegrationId, ConnectionStatus>
  lastTestedAt: Record<IntegrationId, string | null>
  testing: Partial<Record<IntegrationId, boolean>>
  hydrated: boolean

  hydrate: () => Promise<void>
  setEnabled: (id: IntegrationId, enabled: boolean) => void
  setStatus: (id: IntegrationId, status: ConnectionStatus) => void
  setTesting: (id: IntegrationId, testing: boolean) => void
  testConnection: (id: IntegrationId) => Promise<import('@/services/integrations').ConnectionTestResult | undefined>
  refreshStatuses: () => Promise<void>
}

export const useIntegrationsStore = create<IntegrationsStore>((set, get) => ({
  enabled: { ...defaultEnabled(), ...(persisted.enabled ?? {}) } as Record<IntegrationId, boolean>,
  status: { ...defaultStatus(), ...(persisted.status ?? {}) } as Record<IntegrationId, ConnectionStatus>,
  lastTestedAt: Object.fromEntries(
    INTEGRATION_REGISTRY.map((i) => [i.id, persisted.lastTestedAt?.[i.id] ?? null]),
  ) as Record<IntegrationId, string | null>,
  testing: {},
  hydrated: false,

  hydrate: async () => {
    await get().refreshStatuses()
    set({ hydrated: true })
  },

  setEnabled: (id, enabled) => {
    set((s) => {
      const nextEnabled = { ...s.enabled, [id]: enabled }
      const nextStatus: ConnectionStatus = enabled
        ? s.status[id] === 'disabled'
          ? 'unknown'
          : s.status[id]
        : 'disabled'
      const next = {
        enabled: nextEnabled,
        status: { ...s.status, [id]: nextStatus },
      }
      savePersisted({
        enabled: nextEnabled,
        status: next.status,
        lastTestedAt: s.lastTestedAt,
      })
      return next
    })
  },

  setStatus: (id, status) => {
    set((s) => {
      const nextStatus = { ...s.status, [id]: status }
      savePersisted({
        enabled: s.enabled,
        status: nextStatus,
        lastTestedAt: s.lastTestedAt,
      })
      return { status: nextStatus }
    })
  },

  setTesting: (id, testing) => {
    set((s) => ({ testing: { ...s.testing, [id]: testing } }))
  },

  testConnection: async (id) => {
    const { enabled, setTesting, setStatus } = get()
    setTesting(id, true)
    try {
      const result = await integrationManager.testConnection(id, { enabled: enabled[id] })
      setStatus(id, result.status)
      set((s) => {
        const lastTestedAt = { ...s.lastTestedAt, [id]: new Date().toISOString() }
        savePersisted({
          enabled: s.enabled,
          status: { ...s.status, [id]: result.status },
          lastTestedAt,
        })
        return { lastTestedAt }
      })
      return result
    } finally {
      setTesting(id, false)
    }
  },

  refreshStatuses: async () => {
    const { enabled, status } = get()
    const updates: Partial<Record<IntegrationId, ConnectionStatus>> = {}

    await Promise.all(
      INTEGRATION_REGISTRY.map(async (def) => {
        if (!enabled[def.id]) {
          updates[def.id] = 'disabled'
          return
        }
        if (def.category === 'no-key') {
          updates[def.id] = status[def.id] === 'invalid' ? 'invalid' : 'connected'
          return
        }
        const hasKey = await integrationManager.hasApiKey(def.id)
        if (!hasKey) {
          updates[def.id] = 'missing'
        } else if (status[def.id] === 'missing' || status[def.id] === 'unknown') {
          updates[def.id] = 'unknown'
        }
      }),
    )

    set((s) => {
      const nextStatus = { ...s.status, ...updates } as Record<IntegrationId, ConnectionStatus>
      savePersisted({
        enabled: s.enabled,
        status: nextStatus,
        lastTestedAt: s.lastTestedAt,
      })
      return { status: nextStatus }
    })
  },
}))
