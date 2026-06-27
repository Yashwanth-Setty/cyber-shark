import { motion } from 'framer-motion'
import { CheckCircle, XCircle, AlertTriangle, Info, Shield, Copy, Check } from 'lucide-react'
import clsx from 'clsx'
import { useState, useEffect } from 'react'
import type { ThreatLevel } from '@/store'

export * from './premium'

// ---- Risk Score Ring ----
interface RiskScoreProps {
  score: number
  size?: 'sm' | 'md' | 'lg'
  animated?: boolean
}

export function RiskScore({ score, size = 'md', animated = true }: RiskScoreProps) {
  const r = size === 'sm' ? 22 : size === 'md' ? 32 : 44
  const stroke = size === 'sm' ? 3 : size === 'md' ? 4 : 5
  const circum = 2 * Math.PI * r
  const offset = circum - (score / 100) * circum

  const color = score >= 80 ? '#ef4444' : score >= 60 ? '#f97316' : score >= 40 ? '#eab308' : '#10b981'
  const glow = score >= 80 ? 'rgba(239,68,68,0.4)' : score >= 60 ? 'rgba(249,115,22,0.4)' : 'rgba(234,179,8,0.3)'

  const dim = (r + stroke + 4) * 2
  const center = dim / 2

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={dim} height={dim} style={{ filter: `drop-shadow(0 0 6px ${glow})` }}>
        <circle cx={center} cy={center} r={r} fill="none" stroke="#1e2d45" strokeWidth={stroke} />
        <motion.circle
          cx={center}
          cy={center}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circum}
          strokeDashoffset={animated ? circum : offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
          animate={animated ? { strokeDashoffset: offset } : {}}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={clsx(
          'font-bold leading-none',
          size === 'sm' ? 'text-xs' : size === 'md' ? 'text-sm' : 'text-xl',
        )} style={{ color }}>
          {score}
        </span>
        {size !== 'sm' && <span className="text-[8px] text-slate-500 mt-0.5">/ 100</span>}
      </div>
    </div>
  )
}

// ---- Threat Level Badge ----
interface ThreatBadgeProps {
  level: ThreatLevel
  size?: 'sm' | 'md' | 'lg'
  pulse?: boolean
}

const LEVEL_CONFIG: Record<ThreatLevel, { label: string; color: string; bg: string; border: string; dot: string }> = {
  critical: { label: 'CRITICAL', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', dot: 'bg-red-400' },
  high: { label: 'HIGH', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30', dot: 'bg-orange-400' },
  medium: { label: 'MEDIUM', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', dot: 'bg-yellow-400' },
  low: { label: 'LOW', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30', dot: 'bg-green-400' },
  info: { label: 'INFO', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30', dot: 'bg-blue-400' },
  clean: { label: 'CLEAN', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', dot: 'bg-emerald-400' },
}

export function ThreatBadge({ level, size = 'md', pulse = false }: ThreatBadgeProps) {
  const cfg = LEVEL_CONFIG[level]
  return (
    <span className={clsx(
      'inline-flex items-center gap-1.5 rounded-md border font-semibold tracking-wider',
      cfg.color, cfg.bg, cfg.border,
      size === 'sm' ? 'px-1.5 py-0.5 text-[9px]' : size === 'md' ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs',
    )}>
      <span className={clsx('rounded-full flex-shrink-0', cfg.dot, size === 'sm' ? 'w-1 h-1' : 'w-1.5 h-1.5', pulse && 'animate-pulse')} />
      {cfg.label}
    </span>
  )
}

// ---- Check Status Row ----
interface CheckRowProps {
  label: string
  status: 'pass' | 'fail' | 'suspicious' | 'warn'
  detail: string
  animated?: boolean
  delay?: number
}

export function CheckRow({ label, status, detail, animated = true, delay = 0 }: CheckRowProps) {
  const icons = {
    pass: <CheckCircle size={14} className="text-green-400 flex-shrink-0" />,
    fail: <XCircle size={14} className="text-red-400 flex-shrink-0" />,
    suspicious: <AlertTriangle size={14} className="text-yellow-400 flex-shrink-0" />,
    warn: <AlertTriangle size={14} className="text-orange-400 flex-shrink-0" />,
  }

  const content = (
    <div className="flex items-start gap-3 py-2.5 border-b border-[#1e2d45] last:border-0">
      {icons[status]}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-300">{label}</span>
          <span className={clsx(
            'text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded',
            status === 'pass' ? 'text-green-400 bg-green-500/10' :
            status === 'fail' ? 'text-red-400 bg-red-500/10' :
            'text-yellow-400 bg-yellow-500/10',
          )}>
            {status === 'pass' ? 'PASS' : status === 'fail' ? 'FAIL' : 'WARN'}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{detail}</p>
      </div>
    </div>
  )

  if (!animated) return content

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.3 }}
    >
      {content}
    </motion.div>
  )
}

// ---- IOC Table ----
interface IOC {
  type: string
  value: string
  severity: string
}

export function IOCTable({ iocs }: { iocs: IOC[] }) {
  const [copied, setCopied] = useState<string | null>(null)

  const copy = (value: string) => {
    navigator.clipboard.writeText(value)
    setCopied(value)
    setTimeout(() => setCopied(null), 1500)
  }

  const severityColor = (s: string) =>
    s === 'critical' ? 'text-red-400 bg-red-500/10 border-red-500/20' :
    s === 'high' ? 'text-orange-400 bg-orange-500/10 border-orange-500/20' :
    s === 'medium' ? 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' :
    'text-green-400 bg-green-500/10 border-green-500/20'

  if (iocs.length === 0) return (
    <div className="py-6 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
      <CheckCircle size={20} className="text-green-400" />
      No IOCs detected
    </div>
  )

  return (
    <div className="space-y-1">
      {iocs.map((ioc, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="flex items-center gap-3 px-3 py-2.5 bg-[#0f1520] rounded-lg border border-[#1e2d45] hover:border-[#2a3d5a] group transition-colors"
        >
          <span className="text-[10px] font-bold text-slate-500 w-16 flex-shrink-0 uppercase">{ioc.type}</span>
          <span className="flex-1 text-xs font-mono text-slate-300 truncate">{ioc.value}</span>
          <span className={clsx('text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border', severityColor(ioc.severity))}>
            {ioc.severity}
          </span>
          <button
            onClick={() => copy(ioc.value)}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/10 rounded"
          >
            {copied === ioc.value
              ? <Check size={11} className="text-green-400" />
              : <Copy size={11} className="text-slate-500" />}
          </button>
        </motion.div>
      ))}
    </div>
  )
}

// ---- MITRE ATT&CK Pills ----
export function MitrePills({ techniques }: { techniques: string[] }) {
  const ALL = {
    'T1566.001': { name: 'Spearphishing Attachment', tactic: 'Initial Access' },
    'T1566.002': { name: 'Spearphishing Link', tactic: 'Initial Access' },
    'T1059.001': { name: 'PowerShell', tactic: 'Execution' },
    'T1059.003': { name: 'Windows Command Shell', tactic: 'Execution' },
    'T1547.001': { name: 'Registry Run Keys', tactic: 'Persistence' },
    'T1055': { name: 'Process Injection', tactic: 'Defense Evasion' },
    'T1003': { name: 'OS Credential Dumping', tactic: 'Credential Access' },
    'T1082': { name: 'System Info Discovery', tactic: 'Discovery' },
    'T1486': { name: 'Data Encrypted for Impact', tactic: 'Impact' },
    'T1071.001': { name: 'Web Protocols C2', tactic: 'C2' },
    'T1071': { name: 'App Layer Protocol', tactic: 'C2' },
    'T1598.003': { name: 'Spearphishing Link', tactic: 'Reconnaissance' },
    'T1056.003': { name: 'Web Portal Capture', tactic: 'Collection' },
    'T1562.001': { name: 'Disable/Modify Tools', tactic: 'Defense Evasion' },
    'T1078': { name: 'Valid Accounts', tactic: 'Privilege Escalation' },
    'T1110.001': { name: 'Password Guessing', tactic: 'Credential Access' },
    'T1573': { name: 'Encrypted Channel', tactic: 'C2' },
  } as Record<string, { name: string; tactic: string }>

  if (techniques.length === 0) return (
    <div className="text-sm text-slate-500 py-2">No MITRE techniques identified</div>
  )

  return (
    <div className="flex flex-wrap gap-2">
      {techniques.map((t, i) => {
        const info = ALL[t]
        return (
          <motion.div
            key={t}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.06 }}
            className="group relative"
          >
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-purple-500/10 border border-purple-500/25 rounded-lg cursor-pointer hover:border-purple-500/50 transition-all">
              <Shield size={10} className="text-purple-400" />
              <span className="text-[10px] font-bold font-mono text-purple-300">{t}</span>
            </div>
            {info && (
              <div className="absolute bottom-full left-0 mb-1.5 w-48 bg-[#131c2e] border border-[#2a3d5a] rounded-lg p-2.5 text-[10px] z-10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl">
                <div className="font-semibold text-slate-200">{info.name}</div>
                <div className="text-slate-500 mt-0.5">Tactic: {info.tactic}</div>
              </div>
            )}
          </motion.div>
        )
      })}
    </div>
  )
}

// ---- Scan Animation ----
interface ScanAnimationProps {
  steps: string[]
  onComplete: () => void
  duration?: number
}

export function ScanAnimation({ steps, onComplete, duration = 400 }: ScanAnimationProps) {
  const [currentStep, setCurrentStep] = useState(0)

  useEffect(() => {
    let step = 0
    setCurrentStep(0)
    const advance = () => {
      if (step >= steps.length) {
        onComplete()
        return
      }
      setCurrentStep(step)
      step++
      setTimeout(advance, duration)
    }
    const timer = setTimeout(advance, 100)
    return () => clearTimeout(timer)
  }, [steps, onComplete, duration])

  const progress = ((currentStep + 1) / steps.length) * 100

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <div className="relative h-1.5 bg-[#1e2d45] rounded-full overflow-hidden">
        <motion.div
          className="absolute left-0 top-0 h-full bg-gradient-to-r from-blue-600 to-purple-600 rounded-full"
          initial={{ width: '0%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Steps */}
      <div className="space-y-2">
        {steps.map((step, i) => {
          const status = i < currentStep ? 'done' : i === currentStep ? 'active' : 'pending'
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0.3 }}
              animate={{ opacity: status === 'pending' ? 0.3 : 1 }}
              className="flex items-center gap-3"
            >
              <div className={clsx(
                'w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0',
                status === 'done' ? 'bg-green-500/20' : status === 'active' ? 'bg-blue-500/20' : 'bg-[#1e2d45]',
              )}>
                {status === 'done'
                  ? <Check size={9} className="text-green-400" />
                  : status === 'active'
                  ? <motion.div className="w-2 h-2 bg-blue-400 rounded-full" animate={{ scale: [1, 1.4, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                  : <div className="w-2 h-2 bg-[#2a3d5a] rounded-full" />}
              </div>
              <span className={clsx(
                'text-xs',
                status === 'done' ? 'text-slate-400' : status === 'active' ? 'text-blue-300 font-medium' : 'text-slate-600',
              )}>
                {step}
              </span>
              {status === 'active' && (
                <motion.span
                  animate={{ opacity: [1, 0] }}
                  transition={{ repeat: Infinity, duration: 0.6 }}
                  className="text-blue-400 text-xs"
                >
                  ...
                </motion.span>
              )}
            </motion.div>
          )
        })}
      </div>

      <div className="text-xs text-slate-500 text-center">
        Step {Math.min(currentStep + 1, steps.length)} of {steps.length}
      </div>
    </div>
  )
}

// ---- Section Header ----
export function SectionHeader({ title, subtitle, icon: Icon }: { title: string; subtitle?: string; icon?: React.ElementType }) {
  return (
    <div className="flex items-start gap-3 mb-4">
      {Icon && (
        <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/25 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Icon size={15} className="text-blue-400" />
        </div>
      )}
      <div>
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  )
}

// ---- Drop Zone ----
import { useDropzone } from 'react-dropzone'
import { Upload } from 'lucide-react'

interface DropZoneProps {
  onDrop: (files: File[]) => void
  accept?: Record<string, string[]>
  label?: string
  hint?: string
}

export function DropZone({ onDrop, accept, label = 'Drop file here', hint = 'or click to browse' }: DropZoneProps) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept })

  return (
    <div
      {...getRootProps()}
      className={clsx(
        'relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300 group overflow-hidden',
        isDragActive
          ? 'border-cyan-400 bg-cyan-500/10 scale-[1.01]'
          : 'border-white/10 hover:border-cyan-500/40 hover:bg-gradient-to-br hover:from-blue-500/5 hover:to-purple-500/5 glass-card',
      )}
    >
      <input {...getInputProps()} />
      {isDragActive && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-b from-cyan-500/10 to-transparent pointer-events-none"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ repeat: Infinity, duration: 1.2 }}
        />
      )}
      <motion.div
        animate={isDragActive ? { scale: 1.05, y: -4 } : { scale: 1, y: 0 }}
        className="relative flex flex-col items-center gap-3"
      >
        <div className={clsx(
          'w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300 border',
          isDragActive
            ? 'bg-cyan-500/20 border-cyan-500/40 shadow-lg shadow-cyan-500/20'
            : 'bg-gradient-to-br from-cyber-surface to-cyber-card border-white/10 group-hover:border-cyan-500/30 group-hover:shadow-cyber',
        )}>
          <Upload size={24} className={clsx('transition-colors', isDragActive ? 'text-cyan-400' : 'text-slate-500 group-hover:text-cyan-400')} />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors">{label}</p>
          <p className="text-xs text-slate-500 mt-1">{hint}</p>
        </div>
        {isDragActive && (
          <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-sm text-cyan-400 font-medium">
            Release to analyze →
          </motion.p>
        )}
      </motion.div>
    </div>
  )
}

// ---- Recommendation List ----
export function Recommendations({ items }: { items: string[] }) {
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -5 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.07 }}
          className="flex items-start gap-2.5 p-3 bg-[#0f1520] rounded-lg border border-[#1e2d45]"
        >
          <div className="w-5 h-5 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
            <span className="text-[9px] font-bold text-blue-400">{i + 1}</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{item}</p>
        </motion.div>
      ))}
    </div>
  )
}
