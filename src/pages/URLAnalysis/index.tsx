import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Globe, Search, X, Plus, AlertTriangle } from 'lucide-react'
import { ExportButton } from '@/components/ui'
import { Button } from '@/components/ui/shadcn/button'
import {
  InvestigationHeader,
  ActionToolbar,
  SectionCard,
} from '@/components/enterprise'
import { ScanProgress } from '@/components/enterprise/ScanProgress'
import { UnifiedAnalysisResults } from '@/components/enterprise/UnifiedAnalysisResults'
import { analyzeUrl, type UrlIntelligenceReport } from '@/services/intelligence'
import { useIntegrationsStore } from '@/store/integrations'
import { urlReportToEvidence } from '@/lib/analysisToEvidence'
import { urlToDisplay } from '@/lib/analysisDisplayMappers'
import { useAnalysisInvestigation } from '@/hooks/useAnalysisInvestigation'

const SCAN_STEPS = [
  'Normalizing URL',
  'Resolving domain',
  'Querying VirusTotal',
  'Checking URLhaus feed',
  'Scanning URLScan.io',
  'Checking Google Safe Browsing',
  'Querying AlienVault OTX',
  'Enriching via SecurityTrails',
  'Correlating provider signals',
  'Computing unified risk score',
]

type ScanState = 'idle' | 'scanning' | 'results'

export function URLAnalysis() {
  const [url, setUrl] = useState('')
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [step, setStep] = useState(0)
  const [report, setReport] = useState<UrlIntelligenceReport | null>(null)
  const { enabled } = useIntegrationsStore()
  const { added, addToInvestigation, resetAdded } = useAnalysisInvestigation()

  const startScan = async (targetUrl?: string) => {
    const u = targetUrl || url || 'http://microsofft-login.ru/secure/auth'
    setUrl(u)
    setScanState('scanning')
    setStep(0)
    setReport(null)
    resetAdded()

    let s = 0
    const advance = () => {
      s++
      setStep(s)
      if (s < SCAN_STEPS.length) setTimeout(advance, 280 + Math.random() * 180)
    }
    setTimeout(advance, 120)

    try {
      const result = await analyzeUrl(u, { enabledProviders: enabled })
      setReport(result)
      setStep(SCAN_STEPS.length)
      setTimeout(() => setScanState('results'), 350)
    } catch {
      setStep(SCAN_STEPS.length)
      setTimeout(() => setScanState('results'), 350)
    }
  }

  const handleAdd = () => {
    if (!report) return
    addToInvestigation(urlReportToEvidence(report))
  }

  const reset = () => {
    setScanState('idle')
    setUrl('')
    setReport(null)
    resetAdded()
  }

  return (
    <div className="p-6 space-y-6 min-h-full max-w-5xl mx-auto overflow-x-hidden">
      <InvestigationHeader
        icon={Globe}
        title="URL Analysis"
        subtitle="Deep inspection enriched by Integration Manager providers"
        actions={
          scanState !== 'idle' ? (
            <ActionToolbar>
              {scanState === 'results' && report && (
                <>
                  <Button size="sm" onClick={handleAdd} disabled={added} className="gap-1.5">
                    <Plus size={14} />
                    {added ? 'Added to Investigation' : 'Add to Investigation'}
                  </Button>
                  <ExportButton label="Export Report" />
                </>
              )}
              <Button variant="secondary" size="sm" onClick={reset} className="gap-1.5">
                <X size={12} /> New Scan
              </Button>
            </ActionToolbar>
          ) : undefined
        }
      />

      <AnimatePresence mode="wait">
        {scanState === 'idle' && (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            <SectionCard title="Analyze URL" description="Enter a suspicious URL or select a demo sample">
              <div className="flex gap-2">
                <div className="flex-1 relative min-w-0">
                  <Globe size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cs-text-muted)]" />
                  <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && url && startScan()}
                    placeholder="https://example.com or paste suspicious URL..."
                    className="w-full h-9 cs-input pl-9 text-xs"
                  />
                </div>
                <Button onClick={() => startScan()} className="gap-2 flex-shrink-0">
                  <Search size={14} /> Analyze
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {['http://microsofft-login.ru/secure', 'hxxp://paypa1-verify.com/auth', 'https://cdn-storage.vercel.app/update.exe'].map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => { setUrl(u); startScan(u) }}
                    className="text-[10px] px-2 py-1 rounded bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] font-mono transition-colors"
                  >
                    {u.length > 48 ? `${u.slice(0, 48)}…` : u}
                  </button>
                ))}
              </div>
            </SectionCard>
          </motion.div>
        )}

        {scanState === 'scanning' && (
          <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ScanProgress title="URL Intelligence Pipeline" subtitle={url} steps={SCAN_STEPS} currentStep={step} icon={Globe} />
          </motion.div>
        )}

        {scanState === 'results' && !report && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <SectionCard title="Analysis Failed">
              <div className="flex items-center gap-2 text-red-500 text-sm">
                <AlertTriangle size={16} />
                Unable to complete URL analysis. Try again or verify the URL format.
              </div>
            </SectionCard>
          </motion.div>
        )}

        {scanState === 'results' && report && (
          <motion.div key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <UnifiedAnalysisResults data={urlToDisplay(report, SCAN_STEPS)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
