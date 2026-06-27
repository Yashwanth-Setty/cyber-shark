import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, Upload, X, Plus, AlertTriangle } from 'lucide-react'
import { DropZone } from '@/components/ui'
import { Button } from '@/components/ui/shadcn/button'
import {
  InvestigationHeader,
  ActionToolbar,
  SectionCard,
} from '@/components/enterprise'
import { ScanProgress } from '@/components/enterprise/ScanProgress'
import { UnifiedAnalysisResults } from '@/components/enterprise/UnifiedAnalysisResults'
import { analyzeEmail, type EmailIntelligenceReport } from '@/services/intelligence'
import { useIntegrationsStore } from '@/store/integrations'
import { emailReportToEvidence } from '@/lib/analysisToEvidence'
import { emailToDisplay } from '@/lib/analysisDisplayMappers'
import { useAnalysisInvestigation } from '@/hooks/useAnalysisInvestigation'

const SAMPLE_EMAIL = `From: PayPal Security Team <security@paypa1.com>
To: user@company.com
Subject: [URGENT] Your PayPal Account Has Been Suspended
Date: Thu, 26 Jun 2025 08:41:33 -0500
Reply-To: attacker@protonmail.com
Message-ID: <fake-msg-id@paypa1.com>
X-Mailer: Microsoft Outlook 16.0

Dear Valued Customer,

We have detected SUSPICIOUS ACTIVITY on your PayPal account. Your account
has been TEMPORARILY SUSPENDED for your protection.

Your account will be PERMANENTLY CLOSED in 24 HOURS if you do not verify
your identity immediately.

CLICK HERE TO VERIFY YOUR ACCOUNT:
http://paypa1-verify.com/auth?ref=99238

If you fail to verify within 24 hours, your funds will be held for 180 days.

PayPal Security Team`

const SCAN_STEPS = [
  'Parsing email structure',
  'Analyzing email headers',
  'Verifying SPF record',
  'Checking DKIM signature',
  'Validating DMARC policy',
  'Tracing received chain',
  'Analyzing sender reputation',
  'Scanning body for phishing patterns',
  'Detecting urgency indicators',
  'Extracting embedded links',
  'Scoring BEC indicators',
  'Extracting IOCs',
  'Enriching IOCs via threat feeds',
  'Analysis complete',
]

type ScanState = 'idle' | 'scanning' | 'results'

export function EmailAnalysis() {
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [step, setStep] = useState(0)
  const [emailText, setEmailText] = useState('')
  const [report, setReport] = useState<EmailIntelligenceReport | null>(null)
  const { enabled } = useIntegrationsStore()
  const { added, addToInvestigation, resetAdded } = useAnalysisInvestigation()

  const runAnalysis = async (text: string) => {
    setScanState('scanning')
    setStep(0)
    setReport(null)
    resetAdded()

    let s = 0
    const advance = () => {
      s++
      setStep(s)
      if (s < SCAN_STEPS.length) setTimeout(advance, 260 + Math.random() * 140)
    }
    setTimeout(advance, 120)

    try {
      const result = await analyzeEmail(text, { enabledProviders: enabled })
      setReport(result)
      setStep(SCAN_STEPS.length)
      setTimeout(() => setScanState('results'), 300)
    } catch {
      setStep(SCAN_STEPS.length)
      setTimeout(() => setScanState('results'), 300)
    }
  }

  const handleFileDrop = (files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setEmailText(text)
      void runAnalysis(text)
    }
    reader.readAsText(file)
  }

  const handleAdd = () => {
    if (!report) return
    addToInvestigation(emailReportToEvidence(report))
  }

  const reset = () => {
    setScanState('idle')
    setEmailText('')
    setReport(null)
    resetAdded()
  }

  return (
    <div className="p-6 space-y-6 min-h-full max-w-5xl mx-auto overflow-x-hidden">
      <InvestigationHeader
        icon={Mail}
        title="Email Analysis"
        subtitle="Header inspection, phishing detection, and IOC enrichment"
        actions={
          scanState !== 'idle' ? (
            <ActionToolbar>
              {scanState === 'results' && report && (
                <Button size="sm" onClick={handleAdd} disabled={added} className="gap-1.5">
                  <Plus size={14} />
                  {added ? 'Added to Investigation' : 'Add to Investigation'}
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={reset} className="gap-1.5">
                <X size={12} /> New Analysis
              </Button>
            </ActionToolbar>
          ) : undefined
        }
      />

      <AnimatePresence mode="wait">
        {scanState === 'idle' && (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            <SectionCard title="Email Input" description="Paste raw email source or drop an .eml / .msg file">
              <textarea
                value={emailText}
                onChange={(e) => setEmailText(e.target.value)}
                placeholder="Paste the full email source here including headers..."
                rows={8}
                className="w-full cs-input px-3 py-2 text-xs font-mono resize-none"
              />
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <Button onClick={() => { setEmailText(SAMPLE_EMAIL); void runAnalysis(SAMPLE_EMAIL) }} className="gap-2">
                  <Mail size={13} /> Analyze Demo Phishing Email
                </Button>
                <Button variant="secondary" onClick={() => emailText.trim() && runAnalysis(emailText)} disabled={!emailText.trim()} className="gap-2">
                  <Upload size={13} /> Analyze Pasted Email
                </Button>
              </div>
            </SectionCard>

            <DropZone
              onDrop={handleFileDrop}
              accept={{ 'message/rfc822': ['.eml'], 'application/vnd.ms-outlook': ['.msg'] }}
              label="Drop .eml or .msg file"
              hint="Supports .eml, .msg — Outlook and standard email formats"
            />
          </motion.div>
        )}

        {scanState === 'scanning' && (
          <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ScanProgress title="Email Security Pipeline" steps={SCAN_STEPS} currentStep={step} icon={Mail} />
          </motion.div>
        )}

        {scanState === 'results' && !report && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <SectionCard title="Analysis Failed">
              <div className="flex items-center gap-2 text-red-500 text-sm">
                <AlertTriangle size={16} />
                Unable to parse email content. Verify headers and body are included.
              </div>
            </SectionCard>
          </motion.div>
        )}

        {scanState === 'results' && report && (
          <motion.div key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <UnifiedAnalysisResults data={emailToDisplay(report, SCAN_STEPS)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
