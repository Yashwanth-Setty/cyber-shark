import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ScrollText, CheckCircle, AlertTriangle, Clock, X, Shield, Activity, FileText } from 'lucide-react'
import { RiskScore, ThreatBadge, IOCTable, MitrePills, Recommendations, DropZone, SectionHeader } from '@/components/ui'
import { LOG_RESULTS } from '@/data/mockData'
import { useStore } from '@/store'
import clsx from 'clsx'

const LOG_TYPES = [
  'Windows Event Log (.evtx)', 'Linux Syslog', 'Apache/Nginx Access Log',
  'Firewall Log (Cisco/Fortinet)', 'AWS CloudTrail', 'Azure Activity Log',
]

const SCAN_STEPS = [
  'Ingesting log file...',
  'Detecting log format...',
  'Parsing event structures...',
  'Building event timeline...',
  'Correlating authentication events...',
  'Detecting brute force patterns...',
  'Analyzing PowerShell activity...',
  'Scanning for privilege escalation...',
  'Identifying lateral movement...',
  'Checking for ransomware indicators...',
  'Correlating C2 communications...',
  'Generating incident summary...',
  'Mapping MITRE ATT&CK...',
]

type ScanState = 'idle' | 'scanning' | 'results'

export function LogInvestigation() {
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [step, setStep] = useState(0)
  const [fileName, setFileName] = useState('')
  const { addInvestigation, addNotification } = useStore()

  const startScan = (name?: string) => {
    setFileName(name || 'windows-security-2025-06.evtx')
    setScanState('scanning')
    setStep(0)
    let s = 0
    const advance = () => {
      s++
      setStep(s)
      if (s < SCAN_STEPS.length) {
        setTimeout(advance, 380 + Math.random() * 200)
      } else {
        setTimeout(() => {
          setScanState('results')
          addInvestigation({
            type: 'log',
            title: name || 'windows-security-2025-06.evtx',
            threatLevel: 'high',
            riskScore: 72,
            summary: 'RDP brute force success + privilege escalation + C2 communication detected.',
            tags: ['brute-force', 'rdp', 'c2', 'privilege-escalation'],
          })
          addNotification({ type: 'threat', title: 'Incident Detected in Logs', message: 'Brute force attack with successful compromise detected' })
        }, 300)
      }
    }
    setTimeout(advance, 150)
  }

  const result = LOG_RESULTS.windows

  const severityColor = (s: string) =>
    s === 'critical' ? 'text-red-400 bg-red-500/10 border-red-500/20' :
    s === 'high' ? 'text-orange-400 bg-orange-500/10 border-orange-500/20' :
    s === 'medium' ? 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' :
    'text-blue-400 bg-blue-500/10 border-blue-500/20'

  return (
    <div className="p-6 space-y-6 min-h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-green-500/15 border border-green-500/25 flex items-center justify-center">
            <ScrollText size={17} className="text-green-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Log Investigation</h2>
            <p className="text-xs text-slate-500">AI-powered log parsing, anomaly detection, and incident summary</p>
          </div>
        </div>
        {scanState !== 'idle' && (
          <button onClick={() => setScanState('idle')} className="flex items-center gap-1.5 px-3 py-1.5 bg-[#131c2e] border border-[#1e2d45] rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-all">
            <X size={12} /> New Investigation
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {scanState === 'idle' && (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            <DropZone
              onDrop={(files) => { if (files[0]) startScan(files[0].name) }}
              accept={{ 'application/octet-stream': ['.evtx', '.log', '.txt'], 'text/plain': ['.log', '.txt'] }}
              label="Drop log file here to investigate"
              hint="Supports .evtx, .log, .txt — Windows, Linux, Firewall, Web Server logs"
            />
            <div className="text-center">
              <p className="text-xs text-slate-600 mb-3">— or try demo log —</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {['windows-security-2025-06.evtx', 'apache-access.log', 'fortinet-firewall.log', 'cloudtrail-2025.json'].map((f) => (
                  <button key={f} onClick={() => startScan(f)} className="flex items-center gap-1.5 px-3 py-2 bg-[#131c2e] border border-[#1e2d45] rounded-lg text-xs text-slate-400 hover:border-green-500/30 hover:text-green-400 transition-all">
                    <FileText size={11} />
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div className="cyber-card">
              <p className="text-xs font-semibold text-slate-400 mb-3">Supported Log Sources</p>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                {LOG_TYPES.map((t) => (
                  <div key={t} className="flex items-center gap-2 p-2 bg-[#0f1520] rounded-lg border border-[#1e2d45]">
                    <CheckCircle size={10} className="text-green-400 flex-shrink-0" />
                    <span className="text-[11px] text-slate-400">{t}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {scanState === 'scanning' && (
          <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="cyber-card max-w-xl mx-auto">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-green-500/15 border border-green-500/25 flex items-center justify-center">
                  <motion.div animate={{ opacity: [1, 0.4, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}>
                    <Activity size={18} className="text-green-400" />
                  </motion.div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">AI Log Investigation</p>
                  <p className="text-xs text-green-400 font-mono">{fileName}</p>
                </div>
              </div>

              <div className="relative h-1 bg-[#1e2d45] rounded-full overflow-hidden mb-5">
                <motion.div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-green-600 to-cyan-500 rounded-full"
                  animate={{ width: `${(step / SCAN_STEPS.length) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              <div className="space-y-2">
                {SCAN_STEPS.map((s, i) => (
                  <motion.div key={i} initial={{ opacity: 0.2 }} animate={{ opacity: i <= step ? 1 : 0.25 }} className="flex items-center gap-3">
                    <div className={clsx('w-4 h-4 rounded-full flex items-center justify-center', i < step ? 'bg-green-500/20' : i === step ? 'bg-cyan-500/20' : 'bg-[#1e2d45]')}>
                      {i < step ? <CheckCircle size={10} className="text-green-400" /> : i === step
                        ? <motion.div className="w-2 h-2 bg-cyan-400 rounded-full" animate={{ scale: [1, 1.4, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                        : <div className="w-2 h-2 bg-[#2a3d5a] rounded-full" />}
                    </div>
                    <span className={clsx('text-xs', i < step ? 'text-slate-500 line-through' : i === step ? 'text-cyan-300 font-medium' : 'text-slate-700')}>{s}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {scanState === 'results' && (
          <motion.div key="results" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Summary */}
            <div className="relative overflow-hidden rounded-xl bg-orange-900/20 border border-orange-500/30 p-5">
              <div className="flex items-start gap-4">
                <RiskScore score={result.riskScore} size="lg" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <ThreatBadge level={result.threatLevel} pulse />
                    <span className="text-xs text-slate-500">{result.source}</span>
                    <span className="text-xs text-slate-500">·</span>
                    <span className="text-xs text-slate-500">{result.totalEvents.toLocaleString()} events</span>
                    <span className="text-xs text-slate-500">·</span>
                    <span className="text-xs text-slate-500">{result.analysisTime}s analysis</span>
                  </div>
                  <h3 className="text-sm font-bold text-white mb-1">Successful Brute Force + Compromise Detected</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{result.incidentSummary}</p>
                </div>
              </div>
            </div>

            {/* Timeline + Anomalies */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Attack Timeline */}
              <div className="cyber-card">
                <SectionHeader title="Attack Timeline" subtitle={`${result.timeline.length} key events`} icon={Clock} />
                <div className="relative">
                  <div className="absolute left-4 top-0 bottom-0 w-px bg-[#1e2d45]" />
                  <div className="space-y-3 pl-9">
                    {result.timeline.map((t, i) => (
                      <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="relative">
                        <div className={clsx(
                          'absolute -left-5 w-2.5 h-2.5 rounded-full border-2 border-[#0c1117] mt-1',
                          t.severity === 'critical' ? 'bg-red-400' :
                          t.severity === 'high' ? 'bg-orange-400' : 'bg-yellow-400',
                        )} />
                        <div className="p-2.5 bg-[#0f1520] rounded-lg border border-[#1e2d45]">
                          <div className="flex items-center gap-2 mb-1">
                            <code className="text-[10px] text-slate-500 font-mono">{t.time}</code>
                            <ThreatBadge level={t.severity as any} size="sm" />
                          </div>
                          <p className="text-xs text-slate-300">{t.event}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Anomalies */}
              <div className="cyber-card">
                <SectionHeader title="Detected Anomalies" subtitle={`${result.anomalies.length} suspicious events`} icon={AlertTriangle} />
                <div className="space-y-2">
                  {result.anomalies.map((a, i) => (
                    <motion.div key={i} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className={clsx('p-3 rounded-lg border', severityColor(a.severity))}>
                      <div className="flex items-center gap-2 mb-1">
                        <ThreatBadge level={a.severity as any} size="sm" />
                        <span className="text-xs font-semibold text-slate-200">{a.type}</span>
                        <span className="text-[10px] text-slate-500 ml-auto">EventID: {a.eventId}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">{a.detail}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <code className="text-[10px] text-slate-600 font-mono">{a.time}</code>
                        {a.sourceIP !== 'localhost' && <code className="text-[10px] text-red-400 font-mono">{a.sourceIP}</code>}
                        <span className="text-[10px] text-slate-600">Count: {a.count}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="cyber-card">
                <SectionHeader title="IOCs Extracted" icon={AlertTriangle} />
                <IOCTable iocs={result.iocs} />
              </div>
              <div className="space-y-4">
                <div className="cyber-card">
                  <SectionHeader title="MITRE ATT&CK" icon={Shield} />
                  <MitrePills techniques={result.mitreTechniques} />
                </div>
                <div className="cyber-card">
                  <SectionHeader title="Recommendations" icon={CheckCircle} />
                  <Recommendations items={result.recommendations} />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
