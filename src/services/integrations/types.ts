import type { IntegrationDefinition, IntegrationId } from '@/config/integrations'

export type ConnectionStatus = 'connected' | 'invalid' | 'missing' | 'disabled' | 'unknown'

export interface ConnectionTestResult {
  integrationId: IntegrationId
  success: boolean
  status: ConnectionStatus
  message: string
  mock: boolean
  latencyMs: number
  sample?: Record<string, unknown>
}

export interface IntegrationRuntimeState {
  enabled: boolean
  status: ConnectionStatus
  lastTestedAt: string | null
  configured: boolean
}

export interface IntegrationQueryResult {
  integrationId: IntegrationId
  mock: boolean
  data: Record<string, unknown>
}

export type { IntegrationDefinition, IntegrationId }
