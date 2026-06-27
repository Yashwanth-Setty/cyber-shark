import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileText, CheckCircle, X, Plus, AlertTriangle } from 'lucide-react'
import { DropZone, ExportButton } from '@/components/ui'
import { Button } from '@/components/ui/shadcn/button'
import {
  InvestigationHeader,
  ActionToolbar,
  SectionCard,
} from '@/components/enterprise'
import { ScanProgress } from '@/components/enterprise/ScanProgress'
import { UnifiedAnalysisResults } from '@/components/enterprise/UnifiedAnalysisResults'
import { analyzeDocumentFile, analyzeDemoDocument, type DocumentIntelligenceReport } from '@/services/intelligence'
import { isSupportedDocument } from '@/services/parsers/documentParser'
import { useIntegrationsStore } from '@/store/integrations'
import { documentReportToEvidence } from '@/lib/analysisToEvidence'
import { documentToDisplay } from '@/lib/analysisDisplayMappers'
import { useAnalysisInvestigation } from '@/hooks/useAnalysisInvestigation'

const SCAN_STEPS = [
  'Uploading document',
  'Detecting file type and structure',
  'Computing file hash',
  'Extracting metadata',
  'Scanning for VBA macro patterns',
  'Detecting PowerShell patterns',
  'Scanning for embedded URLs',
  'Checking for JavaScript indicators',
  'Extracting suspicious keywords',
  'Extracting IOCs',
  'Enriching IOCs via threat feeds',
  'Mapping MITRE techniques',
  'Generating risk report',
]

type ScanState = 'idle' | 'scanning' | 'results'

export function DocumentAnalysis() {
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [step, setStep] = useState(0)
  const [fileName, setFileName] = useState('')
  const [report, setReport] = useState<DocumentIntelligenceReport | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { enabled } = useIntegrationsStore()
  const { added, addToInvestigation, resetAdded } = useAnalysisInvestigation()

  const runAnalysis = async (input: File | string) => {
    setScanState('scanning')
    setStep(0)
    setReport(null)
    setErrorMessage(null)
    resetAdded()

    const name = typeof input === 'string' ? input : input.name
    setFileName(name)

    let s = 0
    const advance = () => {
      s++
      setStep(s)
      if (s < SCAN_STEPS.length) setTimeout(advance, 300 + Math.random() * 180)
    }
    setTimeout(advance, 120)

    try {
      const result = typeof input === 'string'
        ? await analyzeDemoDocument(input, { enabledProviders: enabled })
        : await analyzeDocumentFile(input, { enabledProviders: enabled })

      if (result.parseError) setErrorMessage(result.parseError)
      setReport(result)
      setStep(SCAN_STEPS.length)
      setTimeout(() => setScanState('results'), 300)
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Document analysis failed')
      setStep(SCAN_STEPS.length)
      setTimeout(() => setScanState('results'), 300)
    }
  }

  const handleDrop = (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!isSupportedDocument(file.name)) {
      setErrorMessage(`Unsupported file type. Supported: PDF, DOCX, XLSX, PPTX, TXT.`)
      setScanState('results')
      setReport(null)
      setFileName(file.name)
      return
    }
    void runAnalysis(file)
  }

  const handleAdd = () => {
    if (!report || report.parseError) return
    addToInvestigation(documentReportToEvidence(report))
  }

  const reset = () => {
    setScanState('idle')
    setReport(null)
    setErrorMessage(null)
    setFileName('')
    resetAdded()
  }

  const hasValidReport = report && !report.parseError

  return (
    <div className="p-6 space-y-6 min-h-full max-w-5xl mx-auto overflow-x-hidden">
      <InvestigationHeader
        icon={FileText}
        title="Document Analysis"
        subtitle="Static macro detection, IOC extraction, and threat enrichment"
        actions={
          scanState !== 'idle' ? (
            <ActionToolbar>
              {hasValidReport && (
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
            <DropZone
              onDrop={handleDrop}
              accept={{
                'application/pdf': ['.pdf'],
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
                'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
                'text/plain': ['.txt'],
              }}
              label="Drop document here to analyze"
              hint="Supports PDF, DOCX, XLSX, PPTX, TXT — static analysis only, never executed"
            />
            <div className="text-center">
              <p className="text-xs text-[var(--cs-text-muted)] mb-3">— or load a demo —</p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {['Invoice_Q2_2025.docx', 'Payroll_Update.xlsx', 'Presentation.pptx'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => void runAnalysis(f)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-[var(--cs-text-muted)] bg-[var(--cs-surface)] hover:text-[var(--cs-text)] transition-colors"
                  >
                    <FileText size={11} />
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {['VBA Macro Detection', 'PowerShell Patterns', 'Embedded URLs', 'IOC Enrichment'].map((f) => (
                <div key={f} className="flex items-center gap-2 p-2.5 rounded-lg bg-[var(--cs-surface)]">
                  <CheckCircle size={11} className="text-[var(--cs-accent)] flex-shrink-0" />
                  <span className="text-[11px] text-[var(--cs-text-muted)]">{f}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {scanState === 'scanning' && (
          <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ScanProgress title="Document Security Pipeline" subtitle={fileName} steps={SCAN_STEPS} currentStep={step} icon={FileText} />
          </motion.div>
        )}

        {scanState === 'results' && (errorMessage || report?.parseError) && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <SectionCard title="Analysis Error">
              <div className="flex items-start gap-2 text-red-500 text-sm">
                <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
                <span>{errorMessage || report?.parseError}</span>
              </div>
            </SectionCard>
          </motion.div>
        )}

        {scanState === 'results' && hasValidReport && (
          <motion.div key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <UnifiedAnalysisResults data={documentToDisplay(report, SCAN_STEPS)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
