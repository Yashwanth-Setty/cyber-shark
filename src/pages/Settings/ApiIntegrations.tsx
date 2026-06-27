import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Plug,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react'
import { getIntegrationsByCategory, type IntegrationDefinition, type IntegrationId } from '@/config/integrations'
import { integrationManager, type ConnectionStatus } from '@/services/integrations'
import { useIntegrationsStore } from '@/store/integrations'
import { Badge } from '@/components/ui/shadcn/badge'
import { Button } from '@/components/ui/shadcn/button'
import { cn } from '@/lib/utils'
import clsx from 'clsx'

const STATUS_CONFIG: Record<
  ConnectionStatus,
  { label: string; variant: 'low' | 'critical' | 'medium' | 'secondary' | 'outline'; icon: typeof CheckCircle2 }
> = {
  connected: { label: 'Connected', variant: 'low', icon: CheckCircle2 },
  invalid: { label: 'Invalid', variant: 'critical', icon: XCircle },
  missing: { label: 'Missing', variant: 'medium', icon: KeyRound },
  disabled: { label: 'Disabled', variant: 'secondary', icon: WifiOff },
  unknown: { label: 'Unknown', variant: 'outline', icon: Wifi },
}

function StatusBadge({ status }: { status: ConnectionStatus }) {
  const cfg = STATUS_CONFIG[status]
  const Icon = cfg.icon
  return (
    <Badge variant={cfg.variant} className="gap-1">
      <Icon size={11} />
      {cfg.label}
    </Badge>
  )
}

function EnableToggle({
  enabled,
  onChange,
}: {
  enabled: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={clsx(
        'relative w-10 h-5 rounded-full transition-colors flex-shrink-0',
        enabled ? 'bg-[var(--cs-accent)]' : 'bg-[var(--cs-border)]',
      )}
    >
      <div
        className={clsx(
          'absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow-sm',
          enabled ? 'left-5' : 'left-0.5',
        )}
      />
    </button>
  )
}

function IntegrationCard({ def }: { def: IntegrationDefinition }) {
  const {
    enabled,
    status,
    testing,
    lastTestedAt,
    setEnabled,
    testConnection,
    setStatus,
  } = useIntegrationsStore()

  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [keyLoaded, setKeyLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [lastMessage, setLastMessage] = useState<string | null>(null)

  const id = def.id as IntegrationId
  const isTesting = Boolean(testing[id])
  const isEnabled = enabled[id]
  const currentStatus = status[id]

  const loadKey = useCallback(async () => {
    if (def.category !== 'api-key') {
      setKeyLoaded(true)
      return
    }
    const stored = await integrationManager.getApiKey(id)
    setApiKey(stored ?? '')
    setKeyLoaded(true)
  }, [def.category, id])

  useEffect(() => {
    loadKey()
  }, [loadKey])

  const handleSaveKey = async () => {
    setSaving(true)
    try {
      await integrationManager.setApiKey(id, apiKey)
      if (!apiKey.trim()) {
        setStatus(id, 'missing')
      } else {
        setStatus(id, 'unknown')
      }
      setLastMessage(apiKey.trim() ? 'API key saved securely.' : 'API key removed.')
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    setLastMessage(null)
    const result = await testConnection(id)
    if (result) setLastMessage(result.message)
  }

  return (
    <div
      className={cn(
        'cyber-card flex flex-col gap-3 transition-opacity',
        !isEnabled && 'opacity-60',
      )}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--cs-accent-muted)] border border-[var(--cs-border)] flex items-center justify-center flex-shrink-0">
          <Plug size={16} className="text-[var(--cs-accent)]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-[var(--cs-text)]">{def.name}</p>
            <StatusBadge status={currentStatus} />
            {def.category === 'no-key' && (
              <Badge variant="secondary" className="text-[10px]">No key required</Badge>
            )}
          </div>
          <p className="text-[11px] text-[var(--cs-text-muted)] mt-0.5 leading-relaxed">{def.description}</p>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <span className="text-[9px] uppercase tracking-wider text-[var(--cs-text-muted)]">Enabled</span>
          <EnableToggle enabled={isEnabled} onChange={(v) => setEnabled(id, v)} />
        </div>
      </div>

      {def.category === 'api-key' && keyLoaded && (
        <div className="space-y-2">
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={def.keyPlaceholder}
              disabled={!isEnabled}
              className="cyber-input pr-10 font-mono text-xs"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--cs-text-muted)] hover:text-[var(--cs-text)]"
              aria-label={showKey ? 'Hide API key' : 'Show API key'}
            >
              {showKey ? <EyeOff size={13} /> : <Eye size={13} />}
            </button>
          </div>
          {def.keyHint && (
            <p className="text-[10px] text-[var(--cs-text-muted)]">{def.keyHint}</p>
          )}
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={handleSaveKey}
              disabled={!isEnabled || saving}
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : <KeyRound size={13} />}
              Save Key
            </Button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-1 border-t border-[var(--cs-border)]">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            size="sm"
            variant="outline"
            onClick={handleTest}
            disabled={!isEnabled || isTesting}
          >
            {isTesting ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <RefreshCw size={13} />
            )}
            Test Connection
          </Button>
          <a
            href={def.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] text-[var(--cs-accent)] hover:underline"
          >
            Docs <ExternalLink size={10} />
          </a>
        </div>
        {lastTestedAt[id] && (
          <span className="text-[9px] text-[var(--cs-text-muted)] tabular-nums">
            Tested {new Date(lastTestedAt[id]!).toLocaleTimeString()}
          </span>
        )}
      </div>

      {lastMessage && (
        <p className="text-[10px] text-[var(--cs-text-secondary)] bg-[var(--cs-surface)] rounded-md px-2.5 py-1.5 border border-[var(--cs-border)]">
          {lastMessage}
        </p>
      )}
    </div>
  )
}

export function ApiIntegrationsPanel() {
  const { hydrate, hydrated, refreshStatuses } = useIntegrationsStore()
  const [storageSecure, setStorageSecure] = useState<boolean | null>(null)

  useEffect(() => {
    void hydrate()
    if (window.electronAPI?.secrets) {
      void window.electronAPI.secrets.isEncryptionAvailable().then(setStorageSecure)
    } else {
      setStorageSecure(false)
    }
  }, [hydrate])

  const apiKeyIntegrations = getIntegrationsByCategory('api-key')
  const noKeyIntegrations = getIntegrationsByCategory('no-key')

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="p-4 bg-[var(--cs-accent-muted)] border border-[var(--cs-border)] rounded-xl flex items-start gap-3">
        <ShieldCheck size={16} className="text-[var(--cs-accent)] flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-xs font-semibold text-[var(--cs-text)]">API Integration Manager</p>
          <p className="text-xs text-[var(--cs-text-muted)] mt-0.5 leading-relaxed">
            Configure threat intelligence feeds and enrichment sources. API keys are stored locally
            {storageSecure === true
              ? ' with OS-level encryption (Electron).'
              : storageSecure === false
                ? ' in browser storage for development — use the Electron app for encrypted storage.'
                : ' securely and never committed to source control.'}
            {' '}When no key is configured, the prototype returns simulated responses.
          </p>
          <div className="flex gap-2 mt-3">
            <Button size="sm" variant="ghost" onClick={() => refreshStatuses()} disabled={!hydrated}>
              <RefreshCw size={13} />
              Refresh Status
            </Button>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <KeyRound size={14} className="text-[var(--cs-accent)]" />
          <h3 className="text-sm font-semibold text-[var(--cs-text)]">API Key Integrations</h3>
          <span className="text-[10px] text-[var(--cs-text-muted)]">({apiKeyIntegrations.length})</span>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {apiKeyIntegrations.map((def) => (
            <IntegrationCard key={def.id} def={def} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Plug size={14} className="text-[var(--cs-accent)]" />
          <h3 className="text-sm font-semibold text-[var(--cs-text)]">No-Key Integrations</h3>
          <span className="text-[10px] text-[var(--cs-text-muted)]">({noKeyIntegrations.length})</span>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {noKeyIntegrations.map((def) => (
            <IntegrationCard key={def.id} def={def} />
          ))}
        </div>
      </section>
    </motion.div>
  )
}
