import { motion } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Copy, Check, Download, FileText, Shield, Zap, Radar,
  ChevronRight, Sparkles
} from 'lucide-react'
import clsx from 'clsx'
import type { ThreatLevel } from '@/store'

// ---- Glass Card ----
export function GlassCard({
  children,
  className,
  glow,
  hover = true,
}: {
  children: ReactNode
  className?: string
  glow?: 'blue' | 'purple' | 'cyan' | 'red' | 'none'
  hover?: boolean
}) {
  return (
    <div
      className={clsx(
        'glass-card rounded-enterprise p-5 relative overflow-hidden',
        hover && 'glass-card-hover transition-all duration-enterprise',
        className,
      )}
    >
      <div className="relative">{children}</div>
    </div>
  )
}

// ---- Cyber Shark Logo ----
export function CyberSharkLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim = size === 'sm' ? 'w-8 h-8' : size === 'md' ? 'w-9 h-9' : 'w-11 h-11'
  const icon = size === 'sm' ? 16 : size === 'md' ? 18 : 22
  return (
    <div className={clsx('relative flex-shrink-0', dim)}>
      <div className={clsx(
        dim,
        'relative rounded-lg bg-[var(--cs-accent)] flex items-center justify-center shadow-enterprise',
      )}>
        <Shield size={icon} className="text-white" strokeWidth={2} />
      </div>
    </div>
  )
}

// ---- Threat Gauge (premium) ----
export function ThreatGauge({
  score,
  label = 'Threat Score',
  sublabel,
  size = 'lg',
  confidence,
  trend,
}: {
  score: number
  label?: string
  sublabel?: string
  size?: 'md' | 'lg'
  confidence?: number
  trend?: 'up' | 'down' | 'stable'
}) {
  const r = size === 'lg' ? 52 : 38
  const stroke = size === 'lg' ? 5 : 4
  const dim = (r + stroke + 8) * 2
  const center = dim / 2
  const circum = 2 * Math.PI * r
  const offset = circum - (score / 100) * circum
  const color = score >= 80 ? '#dc2626' : score >= 60 ? '#ea580c' : score >= 40 ? '#d97706' : '#059669'
  const level = score >= 80 ? 'CRITICAL' : score >= 60 ? 'HIGH' : score >= 40 ? 'ELEVATED' : 'LOW'
  const trendLabel = trend === 'up' ? '↑ Rising' : trend === 'down' ? '↓ Declining' : trend === 'stable' ? '→ Stable' : null
  const trendColor = trend === 'up' ? '#dc2626' : trend === 'down' ? '#059669' : 'var(--cs-text-muted)'

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg width={dim} height={dim}>
          <circle cx={center} cy={center} r={r} fill="none" stroke="var(--cs-border)" strokeWidth={stroke} />
          <motion.circle
            cx={center} cy={center} r={r} fill="none" stroke={color} strokeWidth={stroke}
            strokeDasharray={circum} strokeLinecap="round"
            transform={`rotate(-90 ${center} ${center})`}
            initial={{ strokeDashoffset: circum }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className={clsx('font-bold tabular-nums', size === 'lg' ? 'text-2xl' : 'text-lg')}
            style={{ color }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {score}
          </motion.span>
          <span className="text-[9px] text-[var(--cs-text-muted)] font-medium">/ 100</span>
        </div>
      </div>
      <div className="mt-2 text-center space-y-0.5">
        <div className="text-xs font-medium text-[var(--cs-text)]">{label}</div>
        <div className="text-[10px] font-semibold tracking-wide" style={{ color }}>{level}</div>
        {confidence !== undefined && (
          <div className="text-[10px] text-[var(--cs-text-muted)]">{confidence}% confidence</div>
        )}
        {trendLabel && (
          <div className="text-[10px] font-medium" style={{ color: trendColor }}>{trendLabel}</div>
        )}
        {sublabel && <div className="text-[10px] text-[var(--cs-text-muted)]">{sublabel}</div>}
      </div>
    </div>
  )
}

// ---- IOC Radar / Sonar ----
const RADAR_BLOPS = [
  { x: 62, y: 38, severity: 'critical', delay: 0 },
  { x: 78, y: 55, severity: 'high', delay: 0.4 },
  { x: 45, y: 68, severity: 'medium', delay: 0.8 },
  { x: 35, y: 42, severity: 'high', delay: 1.2 },
  { x: 55, y: 25, severity: 'critical', delay: 1.6 },
]

export function IOCRadar({ activeCount = 7 }: { activeCount?: number }) {
  return (
    <GlassCard className="flex flex-col items-center justify-center min-h-[220px]" glow="cyan">
      <div className="flex items-center gap-2 mb-3 w-full">
        <Radar size={14} className="text-cyan-400" />
        <span className="text-xs font-semibold text-slate-200">IOC Threat Radar</span>
        <span className="ml-auto text-[10px] text-cyan-400 font-mono">{activeCount} active</span>
      </div>
      <div className="relative w-44 h-44">
        {[1, 0.66, 0.33].map((scale, i) => (
          <div
            key={i}
            className="absolute inset-0 rounded-full border border-cyan-500/20"
            style={{ transform: `scale(${scale})` }}
          />
        ))}
        <div className="absolute inset-0 rounded-full border border-cyan-500/10" />
        <motion.div
          className="absolute inset-0 origin-center"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 4, ease: 'linear' }}
        >
          <div
            className="absolute top-1/2 left-1/2 w-1/2 h-0.5 origin-left"
            style={{
              background: 'linear-gradient(90deg, rgba(6,182,212,0.6), transparent)',
              transform: 'translateY(-50%)',
            }}
          />
        </motion.div>
        <div className="absolute top-1/2 left-1/2 w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.8)]" />
        {RADAR_BLOPS.map((b, i) => (
          <motion.div
            key={i}
            className={clsx(
              'absolute w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2',
              b.severity === 'critical' ? 'bg-red-400 shadow-[0_0_8px_rgba(239,68,68,0.8)]' :
              b.severity === 'high' ? 'bg-orange-400 shadow-[0_0_8px_rgba(249,115,22,0.8)]' :
              'bg-yellow-400 shadow-[0_0_8px_rgba(234,179,8,0.8)]',
            )}
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            animate={{ scale: [1, 1.4, 1], opacity: [0.7, 1, 0.7] }}
            transition={{ repeat: Infinity, duration: 2, delay: b.delay }}
          />
        ))}
      </div>
      <div className="flex gap-3 mt-3 text-[9px] text-slate-500">
        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-red-400" /> Critical</span>
        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-orange-400" /> High</span>
        <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-yellow-400" /> Medium</span>
      </div>
    </GlassCard>
  )
}

// ---- MITRE Heatmap ----
const MITRE_TACTICS = [
  'Reconnaissance', 'Initial Access', 'Execution', 'Persistence',
  'Defense Evasion', 'Credential Access', 'Discovery', 'C2', 'Impact',
]

export function MitreHeatmap({
  techniques,
}: {
  techniques: { id: string; name: string; tactic: string; color: string }[]
}) {
  const counts = MITRE_TACTICS.map((tactic) => ({
    tactic,
    count: techniques.filter((t) => t.tactic === tactic).length,
    items: techniques.filter((t) => t.tactic === tactic),
  }))

  const max = Math.max(...counts.map((c) => c.count), 1)

  return (
    <GlassCard glow="purple">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Shield size={14} className="text-purple-400" />
          <span className="text-sm font-semibold text-slate-200">MITRE ATT&CK Heatmap</span>
        </div>
        <span className="text-[10px] text-slate-500">{techniques.length} techniques active</span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
        {counts.map(({ tactic, count, items }) => {
          const intensity = count / max
          return (
            <motion.div
              key={tactic}
              whileHover={{ scale: 1.05, y: -2 }}
              className="group relative rounded-xl p-2.5 text-center cursor-default border border-white/5 transition-all"
              style={{
                background: count > 0
                  ? `rgba(139, 92, 246, ${0.08 + intensity * 0.35})`
                  : 'rgba(15, 21, 32, 0.6)',
                boxShadow: count > 0 ? `0 0 ${8 + intensity * 16}px rgba(139,92,246,${intensity * 0.3})` : undefined,
              }}
            >
              <div className={clsx(
                'text-lg font-bold tabular-nums',
                count > 0 ? 'text-purple-300' : 'text-slate-600',
              )}>
                {count}
              </div>
              <div className="text-[8px] text-slate-500 leading-tight mt-1 line-clamp-2">{tactic}</div>
              {items.length > 0 && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-44 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                  <div className="glass-card rounded-lg p-2 text-left shadow-xl">
                    {items.map((t) => (
                      <div key={t.id} className="text-[9px] py-0.5">
                        <span className="font-mono text-purple-300">{t.id}</span>
                        <span className="text-slate-400 ml-1">{t.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )
        })}
      </div>
    </GlassCard>
  )
}

// ---- Copy Button ----
export function CopyButton({ value, label, className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <button
      onClick={copy}
      className={clsx(
        'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-medium transition-all',
        copied
          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
          : 'bg-white/5 text-slate-400 border border-white/10 hover:bg-blue-500/10 hover:text-blue-300 hover:border-blue-500/30',
        className,
      )}
    >
      {copied ? <Check size={11} /> : <Copy size={11} />}
      {label ?? (copied ? 'Copied' : 'Copy')}
    </button>
  )
}

// ---- Export Button ----
export function ExportButton({
  label = 'Export Report',
  onClick,
  variant = 'primary',
}: {
  label?: string
  onClick?: () => void
  variant?: 'primary' | 'ghost'
}) {
  const handleClick = () => {
    if (onClick) { onClick(); return }
    const blob = new Blob([`Cyber Shark Investigation Report\nGenerated: ${new Date().toISOString()}\n`], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cyber-shark-report-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <button
      onClick={handleClick}
      className={clsx(
        'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
        variant === 'primary'
          ? 'bg-gradient-to-r from-blue-600/80 to-purple-600/80 hover:from-blue-500 hover:to-purple-500 text-white border border-white/10 shadow-lg shadow-blue-500/20'
          : 'bg-white/5 text-slate-400 border border-white/10 hover:text-slate-200 hover:border-blue-500/30',
      )}
    >
      <Download size={12} />
      {label}
    </button>
  )
}

// ---- Pipeline Scan ----
export function PipelineScan({
  steps,
  currentStep,
  title = 'Analysis Pipeline',
}: {
  steps: string[]
  currentStep: number
  title?: string
}) {
  const progress = Math.min(((currentStep + 1) / steps.length) * 100, 100)
  const done = currentStep >= steps.length

  return (
    <GlassCard glow="blue" className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-blue-400" />
          <span className="text-sm font-semibold text-slate-200">{title}</span>
        </div>
        <span className="text-[10px] font-mono text-cyan-400">{Math.round(progress)}%</span>
      </div>
      <div className="relative h-2 bg-cyber-surface/80 rounded-full overflow-hidden border border-white/5">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.35 }}
        />
        <motion.div
          className="absolute inset-y-0 w-8 bg-gradient-to-r from-transparent via-white/30 to-transparent"
          animate={{ left: ['-10%', '110%'] }}
          transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
        />
      </div>
      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {steps.map((step, i) => {
          const status = i < currentStep ? 'done' : i === currentStep && !done ? 'active' : 'pending'
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-xs transition-colors',
                status === 'active' && 'bg-blue-500/10 border border-blue-500/20',
                status === 'done' && 'opacity-60',
                status === 'pending' && 'opacity-35',
              )}
            >
              <div className={clsx(
                'w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 border',
                status === 'done' ? 'bg-emerald-500/20 border-emerald-500/40' :
                status === 'active' ? 'bg-blue-500/20 border-blue-500/40' :
                'bg-cyber-surface border-cyber-border',
              )}>
                {status === 'done' ? <Check size={10} className="text-emerald-400" /> :
                 status === 'active' ? (
                   <motion.div className="w-2 h-2 rounded-full bg-cyan-400" animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                 ) : null}
              </div>
              <span className={status === 'active' ? 'text-cyan-200 font-medium' : 'text-slate-400'}>{step}</span>
            </motion.div>
          )
        })}
      </div>
    </GlassCard>
  )
}

// ---- Analysis Split Layout ----
export function AnalysisSplitLayout({
  summary,
  details,
  actions,
}: {
  summary: ReactNode
  details: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="space-y-4">
      {actions && (
        <div className="flex items-center justify-end gap-2 flex-wrap">{actions}</div>
      )}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-4 space-y-4">{summary}</div>
        <div className="xl:col-span-8 space-y-4">{details}</div>
      </div>
    </div>
  )
}

// ---- Metric Tile ----
export function MetricTile({
  label, value, change, icon: Icon, color = 'blue',
}: {
  label: string
  value: string
  change?: string
  icon: React.ElementType
  color?: 'blue' | 'red' | 'green' | 'purple' | 'cyan'
}) {
  const colors = {
    blue: 'from-blue-500/20 to-blue-600/5 text-blue-400 border-blue-500/20',
    red: 'from-red-500/20 to-red-600/5 text-red-400 border-red-500/20',
    green: 'from-emerald-500/20 to-emerald-600/5 text-emerald-400 border-emerald-500/20',
    purple: 'from-purple-500/20 to-purple-600/5 text-purple-400 border-purple-500/20',
    cyan: 'from-cyan-500/20 to-cyan-600/5 text-cyan-400 border-cyan-500/20',
  }
  return (
    <GlassCard hover className="group">
      <div className="flex items-start justify-between mb-3">
        <div className={clsx('p-2.5 rounded-xl bg-gradient-to-br border', colors[color])}>
          <Icon size={16} />
        </div>
        {change && (
          <span className={clsx(
            'text-[10px] font-semibold px-2 py-0.5 rounded-full',
            change.startsWith('+') ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 bg-white/5',
          )}>
            {change}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-white tracking-tight">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </GlassCard>
  )
}

// ---- Prompt Chip ----
export function PromptChip({ label, icon, onClick }: { label: string; icon?: string; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02, y: -1 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-400 glass-card glass-card-hover border border-white/5 hover:border-cyan-500/30 hover:text-slate-200 transition-colors"
    >
      {icon && <span>{icon}</span>}
      {label}
      <ChevronRight size={11} className="opacity-0 group-hover:opacity-100 text-cyan-400" />
    </motion.button>
  )
}

// ---- Code Block with Copy ----
export function CodeBlock({ code, language = 'code' }: { code: string; language?: string }) {
  return (
    <div className="my-2 rounded-xl overflow-hidden border border-white/10 bg-cyber-bg/80">
      <div className="flex items-center justify-between px-3 py-2 bg-white/[0.03] border-b border-white/5">
        <div className="flex items-center gap-2">
          <FileText size={11} className="text-slate-500" />
          <span className="text-[10px] text-slate-500 font-mono uppercase">{language}</span>
        </div>
        <CopyButton value={code} label="Copy" />
      </div>
      <pre className="p-3 overflow-x-auto text-[11px] leading-relaxed max-h-64">
        <code className="text-emerald-300/90 font-mono">{code}</code>
      </pre>
    </div>
  )
}

// ---- Page Header ----
export function PageHeader({
  icon: Icon, title, subtitle, actions,
}: {
  icon: React.ElementType
  title: string
  subtitle: string
  actions?: ReactNode
}) {
  return (
    <div className="flex items-center justify-between flex-wrap gap-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/25 flex items-center justify-center shadow-lg shadow-blue-500/10">
          <Icon size={18} className="text-cyan-400" />
        </div>
        <div>
          <h2 className="text-base font-bold text-white">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>
      {actions}
    </div>
  )
}

// ---- Status Pill ----
export function StatusPill({ level, pulse }: { level: ThreatLevel; pulse?: boolean }) {
  const cfg: Record<ThreatLevel, string> = {
    critical: 'bg-red-500/15 text-red-400 border-red-500/30',
    high: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    medium: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
    low: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    info: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    clean: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  }
  return (
    <span className={clsx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider', cfg[level])}>
      {pulse && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
      {level}
    </span>
  )
}

// Re-export Zap for logo usage elsewhere
export { Zap }
