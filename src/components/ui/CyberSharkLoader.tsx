import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CyberSharkLogo } from '@/components/ui/premium'
import { cn } from '@/lib/utils'

const LOADING_MESSAGES = [
  'Initializing Threat Engine',
  'Loading IOC Intelligence',
  'Starting AI Analyst',
  'Correlating Evidence',
  'Preparing Investigation Workspace',
  'Cyber Shark Ready',
] as const

const SEGMENTS = 24

/** Minimal fin silhouette — implied identity, not illustrative */
function FinSilhouette() {
  return (
    <svg viewBox="0 0 48 56" className="cs-loader-fin w-10 h-12" aria-hidden>
      <path
        d="M24 4 L38 48 L24 40 L10 48 Z"
        fill="var(--cs-accent)"
        fillOpacity="0.12"
      />
      <path
        d="M24 8 L34 44 L24 38 L14 44 Z"
        fill="none"
        stroke="var(--cs-accent)"
        strokeWidth="0.75"
        strokeOpacity="0.45"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ScanCapsule() {
  return (
    <div className="cs-loader-capsule relative mx-auto" aria-hidden>
      {/* Outer rings */}
      <div className="absolute inset-0 flex items-center justify-center">
        {[0.92, 0.72, 0.52, 0.32].map((scale, i) => (
          <div
            key={i}
            className="absolute rounded-full border border-[var(--cs-accent)] cs-loader-ring"
            style={{
              width: `${scale * 100}%`,
              height: `${scale * 100}%`,
              opacity: 0.08 + i * 0.04,
            }}
          />
        ))}
      </div>

      {/* Radar sweep */}
      <div className="absolute inset-0 cs-loader-radar-sweep rounded-full overflow-hidden">
        <div className="cs-loader-sweep-beam absolute inset-0" />
      </div>

      {/* Thin scan lines */}
      <div className="absolute inset-0 cs-loader-hscan opacity-30" />
      <div className="absolute inset-0 flex flex-col justify-evenly px-4 pointer-events-none">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-px w-full bg-[var(--cs-border)] opacity-40" />
        ))}
      </div>

      {/* Crosshair */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-full h-px bg-[var(--cs-accent)] opacity-[0.08]" />
        <div className="absolute h-full w-px bg-[var(--cs-accent)] opacity-[0.08]" />
      </div>

      {/* Fin — center */}
      <div className="absolute inset-0 flex items-center justify-center cs-loader-fin-wrap">
        <FinSilhouette />
      </div>

      {/* Corner ticks */}
      {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
        <span
          key={corner}
          className={cn(
            'absolute w-3 h-3 border-[var(--cs-accent)] opacity-25',
            corner === 'tl' && 'top-3 left-3 border-t border-l',
            corner === 'tr' && 'top-3 right-3 border-t border-r',
            corner === 'bl' && 'bottom-3 left-3 border-b border-l',
            corner === 'br' && 'bottom-3 right-3 border-b border-r',
          )}
        />
      ))}

      {/* Status readout */}
      <div className="absolute bottom-4 left-0 right-0 text-center">
        <span className="text-[8px] font-mono uppercase tracking-[0.25em] text-[var(--cs-text-muted)] opacity-60">
          Scan Active
        </span>
      </div>
    </div>
  )
}

function ParticleField() {
  const particles = Array.from({ length: 16 }, (_, i) => ({
    id: i,
    top: 15 + (i * 5) % 70,
    delay: i * 0.28,
    w: i % 4 === 0 ? 24 : i % 2 === 0 ? 12 : 4,
  }))

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {particles.map((p) => (
        <span
          key={p.id}
          className={cn(
            'cs-loader-particle absolute rounded-full',
            p.w > 8 ? 'cs-loader-particle-dash' : 'bg-[var(--cs-accent)]',
          )}
          style={{
            top: `${p.top}%`,
            width: p.w > 8 ? p.w : 2,
            height: p.w > 8 ? 1 : 2,
            animationDelay: `${p.delay}s`,
            opacity: p.w > 8 ? 0.2 : undefined,
          }}
        />
      ))}
    </div>
  )
}

function SegmentedProgress({ value }: { value: number }) {
  const filled = Math.round((value / 100) * SEGMENTS)

  return (
    <div className="w-full max-w-md space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--cs-text-muted)]">
          Shark Patrol In Progress
        </span>
        <span className="text-xs font-mono font-semibold tabular-nums text-[var(--cs-accent)]">
          {Math.round(value)}%
        </span>
      </div>
      <div className="flex gap-[3px]">
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <div
            key={i}
            className={cn(
              'h-1 flex-1 rounded-sm transition-all duration-500 ease-out',
              i < filled
                ? 'cs-loader-segment-active bg-[var(--cs-accent)]'
                : 'bg-[var(--cs-accent-muted)]',
            )}
            style={{
              opacity: i < filled ? 0.35 + (i / SEGMENTS) * 0.55 : 0.25,
              transitionDelay: i < filled ? `${i * 15}ms` : '0ms',
            }}
          />
        ))}
      </div>
      <div className="h-px w-full cs-loader-scanner-line relative overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 cs-loader-scanner-fill transition-all duration-300 ease-out"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}

export function CyberSharkLoader({ fullWidth = false }: { fullWidth?: boolean }) {
  const [msgIndex, setMsgIndex] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const msgTimer = setInterval(
      () => setMsgIndex((i) => Math.min(i + 1, LOADING_MESSAGES.length - 1)),
      1100,
    )
    const progTimer = setInterval(
      () => setProgress((p) => (p >= 100 ? 100 : p + 2.5)),
      120,
    )
    return () => {
      clearInterval(msgTimer)
      clearInterval(progTimer)
    }
  }, [])

  return (
    <div
      className={cn(
        'cs-loader-screen relative flex flex-col items-center justify-center overflow-hidden',
        fullWidth ? 'fixed inset-0 z-[100] min-h-screen w-full' : 'min-h-[360px] w-full',
      )}
      role="status"
      aria-live="polite"
      aria-label="Loading Cyber Shark"
    >
      <div className="absolute inset-0 cs-loader-bg" />
      <div className="absolute inset-0 cs-loader-grid" />
      <ParticleField />

      <div className="relative z-10 flex flex-col items-center w-full max-w-2xl px-8 py-12">
        <div className="flex items-center gap-3 mb-12">
          <CyberSharkLogo size="lg" />
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-[var(--cs-text)]">Cyber Shark</h1>
            <p className="text-[11px] text-[var(--cs-text-muted)] mt-0.5">
              AI-native cybersecurity investigation platform
            </p>
          </div>
        </div>

        <div className="mb-12 w-full flex justify-center">
          <ScanCapsule />
        </div>

        <div className="h-6 mb-8 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={msgIndex}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22 }}
              className="text-sm font-medium text-[var(--cs-text-secondary)] tracking-wide"
            >
              {LOADING_MESSAGES[msgIndex]}
            </motion.p>
          </AnimatePresence>
        </div>

        <SegmentedProgress value={progress} />
      </div>
    </div>
  )
}

export function InvestigationWorkspaceLoader() {
  return <CyberSharkLoader fullWidth />
}
