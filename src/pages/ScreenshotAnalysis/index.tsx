import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Camera, AlertTriangle, CheckCircle, FileImage, X } from 'lucide-react'
import {
  RiskScore, ThreatBadge, IOCTable, MitrePills, Recommendations, DropZone, SectionHeader
} from '@/components/ui'
import { SCREENSHOT_RESULTS } from '@/data/mockData'
import { useStore } from '@/store'
import clsx from 'clsx'

const SCAN_STEPS = [
  'Uploading image...',
  'Pre-processing with AI vision model...',
  'Detecting brand elements and logos...',
  'Analyzing form fields and input targets...',
  'Checking for suspicious URLs and redirects...',
  'Scanning for social engineering indicators...',
  'Extracting IOCs...',
  'Mapping to MITRE ATT&CK...',
  'Generating threat summary...',
  'Analysis complete',
]

type ScanState = 'idle' | 'scanning' | 'results'

export function ScreenshotAnalysis() {
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [step, setStep] = useState(0)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string>('')
  const { addInvestigation, addNotification } = useStore()

  const startScan = useCallback((file?: File) => {
    if (file) {
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
      setFileName(file.name)
    } else {
      setPreviewUrl(null)
      setFileName('demo_phishing_screenshot.png')
    }
    setScanState('scanning')
    setStep(0)

    let s = 0
    const advance = () => {
      s++
      setStep(s)
      if (s < SCAN_STEPS.length) {
        setTimeout(advance, 350 + Math.random() * 200)
      } else {
        setTimeout(() => {
          setScanState('results')
          addInvestigation({
            type: 'screenshot',
            title: file?.name || 'demo_phishing_screenshot.png',
            threatLevel: 'critical',
            riskScore: 94,
            summary: 'Microsoft 365 phishing page with credential harvesting detected.',
            tags: ['phishing', 'microsoft', 'credential-harvest'],
          })
          addNotification({
            type: 'threat',
            title: 'Critical Threat in Screenshot',
            message: 'Phishing page detected with 94/100 risk score',
          })
        }, 400)
      }
    }
    setTimeout(advance, 200)
  }, [addInvestigation, addNotification])

  const onDrop = useCallback((files: File[]) => {
    if (files[0]) startScan(files[0])
  }, [startScan])

  const result = SCREENSHOT_RESULTS.phishing

  return (
    <div className="p-6 space-y-6 min-h-full">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center">
            <Camera size={17} className="text-purple-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Screenshot Analysis</h2>
            <p className="text-xs text-slate-500">AI-powered phishing & social engineering detection</p>
          </div>
        </div>
        {scanState !== 'idle' && (
          <button
            onClick={() => { setScanState('idle'); setPreviewUrl(null) }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#131c2e] border border-[#1e2d45] rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:border-[#2a3d5a] transition-all"
          >
            <X size={12} /> New Scan
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {scanState === 'idle' && (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            <DropZone
              onDrop={onDrop}
              accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.bmp', '.gif', '.webp'] }}
              label="Drop screenshot here to analyze"
              hint="Supports PNG, JPEG, BMP, GIF, WebP — or click to browse"
            />
            <div className="text-center">
              <p className="text-xs text-slate-600 mb-3">— or try a demo —</p>
              <button
                onClick={() => startScan()}
                className="cyber-button-primary inline-flex items-center gap-2"
              >
                <Camera size={14} />
                Analyze Demo Phishing Screenshot
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {['Fake Login Pages', 'Brand Impersonation', 'Credential Harvesting', 'Typosquatting', 'Urgency Wording', 'QR Code Phishing'].map((feature) => (
                <div key={feature} className="flex items-center gap-2 p-2.5 bg-[#131c2e] rounded-lg border border-[#1e2d45]">
                  <CheckCircle size={11} className="text-blue-400 flex-shrink-0" />
                  <span className="text-[11px] text-slate-400">{feature}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {scanState === 'scanning' && (
          <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="cyber-card max-w-xl mx-auto">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center">
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
                    <Camera size={18} className="text-purple-400" />
                  </motion.div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">AI Vision Analysis Running</p>
                  <p className="text-xs text-slate-500">{fileName}</p>
                </div>
              </div>

              {/* Progress */}
              <div className="relative h-1.5 bg-[#1e2d45] rounded-full overflow-hidden mb-5">
                <motion.div
                  className="absolute left-0 top-0 h-full bg-gradient-to-r from-purple-600 to-blue-600 rounded-full"
                  animate={{ width: `${(step / SCAN_STEPS.length) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              <div className="space-y-2">
                {SCAN_STEPS.map((s, i) => (
                  <motion.div key={i} initial={{ opacity: 0.2 }} animate={{ opacity: i <= step ? 1 : 0.25 }} className="flex items-center gap-3">
                    <div className={clsx(
                      'w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0',
                      i < step ? 'bg-green-500/20' : i === step ? 'bg-purple-500/20' : 'bg-[#1e2d45]',
                    )}>
                      {i < step
                        ? <CheckCircle size={10} className="text-green-400" />
                        : i === step
                        ? <motion.div className="w-2 h-2 bg-purple-400 rounded-full" animate={{ scale: [1, 1.4, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                        : <div className="w-2 h-2 bg-[#2a3d5a] rounded-full" />}
                    </div>
                    <span className={clsx('text-xs', i < step ? 'text-slate-500 line-through' : i === step ? 'text-purple-300 font-medium' : 'text-slate-700')}>{s}</span>
                    {i === step && <motion.span animate={{ opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 0.5 }} className="text-purple-400 text-xs">...</motion.span>}
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {scanState === 'results' && (
          <motion.div key="results" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Summary Banner */}
            <div className="relative overflow-hidden rounded-xl bg-red-900/20 border border-red-500/30 p-5">
              <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full -translate-y-8 translate-x-8" />
              <div className="relative flex items-start gap-4">
                <RiskScore score={result.riskScore} size="lg" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1.5">
                    <ThreatBadge level={result.threatLevel} pulse />
                    <span className="text-xs text-slate-400">Confidence: <span className="text-white font-semibold">{result.confidence}%</span></span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-400">Analyzed in <span className="text-white font-semibold">{result.analysisTime}s</span></span>
                  </div>
                  <h3 className="text-sm font-bold text-white mb-1">Microsoft 365 Phishing Page Detected</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{result.summary}</p>
                </div>
                <AlertTriangle size={20} className="text-red-400 flex-shrink-0" />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Detected Threats */}
              <div className="cyber-card">
                <SectionHeader title="Detected Threats" subtitle={`${result.detectedThreats.length} indicators found`} icon={AlertTriangle} />
                <div className="space-y-2">
                  {result.detectedThreats.map((t, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.07 }}
                      className={clsx(
                        'p-3 rounded-lg border',
                        t.severity === 'critical' ? 'bg-red-500/5 border-red-500/20' :
                        t.severity === 'high' ? 'bg-orange-500/5 border-orange-500/20' :
                        'bg-yellow-500/5 border-yellow-500/20',
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <ThreatBadge level={t.severity as any} size="sm" />
                        <span className="text-xs font-semibold text-slate-200">{t.type}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{t.description}</p>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* IOCs + MITRE */}
              <div className="space-y-4">
                <div className="cyber-card">
                  <SectionHeader title="Extracted IOCs" subtitle={`${result.iocs.length} indicators`} icon={FileImage} />
                  <IOCTable iocs={result.iocs} />
                </div>

                <div className="cyber-card">
                  <SectionHeader title="MITRE ATT&CK" icon={AlertTriangle} />
                  <MitrePills techniques={result.mitreTechniques} />
                </div>
              </div>
            </div>

            {/* Recommendations */}
            <div className="cyber-card">
              <SectionHeader title="Recommended Actions" subtitle="Immediate response steps" icon={CheckCircle} />
              <Recommendations items={result.recommendations} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
