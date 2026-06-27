import { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react'
import {
  CORRELATION_NODES, CORRELATION_EDGES,
} from '@/data/investigationWorkspaceData'
import clsx from 'clsx'

const EVIDENCE_ID_MAP: Record<string, string> = {
  email: 'ev-email', screenshot: 'ev-screenshot', document: 'ev-document',
  url: 'ev-url', log: 'ev-log', firewall: 'ev-firewall',
}

const NODE_DETAILS: Record<string, { type: string; risk: string; desc: string }> = {
  email: { type: 'Email', risk: 'Critical', desc: 'Spear-phishing entry point with malicious attachment' },
  screenshot: { type: 'Screenshot', risk: 'High', desc: 'Fake login page impersonating Microsoft' },
  document: { type: 'Document', risk: 'High', desc: 'Malicious PDF with PowerShell cradle' },
  url: { type: 'URL', risk: 'Critical', desc: 'Typosquatted credential harvesting domain' },
  log: { type: 'Log', risk: 'Medium', desc: 'Windows security events showing brute-force activity' },
  firewall: { type: 'Firewall', risk: 'Medium', desc: 'Outbound C2 beaconing blocked at perimeter' },
  c2: { type: 'IP Address', risk: 'Critical', desc: 'Known Tor exit node — shared C2 infrastructure' },
}

function getConnected(nodeId: string): Set<string> {
  const set = new Set<string>([nodeId])
  CORRELATION_EDGES.forEach((e) => {
    if (e.from === nodeId) set.add(e.to)
    if (e.to === nodeId) set.add(e.from)
  })
  return set
}

export function CorrelationGraph({
  activeId,
  onSelect,
}: {
  activeId: string
  onSelect: (id: string) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 })
  const [isPanning, setIsPanning] = useState(false)
  const [panStart, setPanStart] = useState({ x: 0, y: 0 })
  const [hoveredNode, setHoveredNode] = useState<string | null>(null)
  const [focusedNode, setFocusedNode] = useState<string | null>(null)

  const activeEvidenceNode = useMemo(() => {
    return Object.entries(EVIDENCE_ID_MAP).find(([, evId]) => evId === activeId)?.[0] ?? null
  }, [activeId])

  const highlightNode = focusedNode ?? hoveredNode ?? activeEvidenceNode
  const connected = useMemo(
    () => (highlightNode ? getConnected(highlightNode) : new Set<string>()),
    [highlightNode],
  )

  const detailNode = focusedNode ?? hoveredNode ?? activeEvidenceNode
  const details = detailNode ? NODE_DETAILS[detailNode] : null
  const detailLabel = detailNode ? CORRELATION_NODES.find((n) => n.id === detailNode)?.label : null

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault()
    setTransform((t) => ({
      ...t,
      scale: Math.min(2.5, Math.max(0.6, t.scale - e.deltaY * 0.001)),
    }))
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  const onMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-node]')) return
    setIsPanning(true)
    setPanStart({ x: e.clientX - transform.x, y: e.clientY - transform.y })
  }

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return
    setTransform((t) => ({ ...t, x: e.clientX - panStart.x, y: e.clientY - panStart.y }))
  }

  const onMouseUp = () => setIsPanning(false)

  const zoomIn = () => setTransform((t) => ({ ...t, scale: Math.min(2.5, t.scale + 0.2) }))
  const zoomOut = () => setTransform((t) => ({ ...t, scale: Math.max(0.6, t.scale - 0.2) }))
  const resetView = () => setTransform({ x: 0, y: 0, scale: 1 })

  const nodeMap = Object.fromEntries(CORRELATION_NODES.map((n) => [n.id, n]))

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className={clsx(
          'relative w-full h-64 bg-[var(--cs-surface)] rounded-lg overflow-hidden select-none',
          isPanning ? 'cursor-grabbing' : 'cursor-grab',
        )}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        <div className="absolute top-2 right-2 z-10 flex gap-1">
          {[
            { icon: ZoomOut, action: zoomOut, label: 'Zoom out' },
            { icon: ZoomIn, action: zoomIn, label: 'Zoom in' },
            { icon: Maximize2, action: resetView, label: 'Reset view' },
          ].map(({ icon: Icon, action, label }) => (
            <button
              key={label}
              onClick={(e) => { e.stopPropagation(); action() }}
              className="p-1.5 rounded-md bg-[var(--cs-card)] shadow-enterprise hover:bg-[var(--cs-accent-muted)] text-[var(--cs-text-muted)]"
              aria-label={label}
            >
              <Icon size={12} />
            </button>
          ))}
        </div>

        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
          <g transform={`translate(${transform.x / 4}, ${transform.y / 4}) scale(${transform.scale})`}>
            {CORRELATION_EDGES.map((edge, i) => {
              const from = nodeMap[edge.from]
              const to = nodeMap[edge.to]
              if (!from || !to) return null
              const lit = highlightNode && (connected.has(edge.from) && connected.has(edge.to))
              return (
                <line
                  key={i}
                  x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                  stroke="var(--cs-accent)"
                  strokeWidth={lit ? 0.6 : 0.25}
                  strokeOpacity={lit ? 0.8 : highlightNode ? 0.15 : 0.35}
                />
              )
            })}
            {CORRELATION_NODES.map((node) => {
              const evId = EVIDENCE_ID_MAP[node.id]
              const isHighlight = highlightNode === node.id
              const isConnected = highlightNode && connected.has(node.id) && !isHighlight
              const dimmed = highlightNode && !connected.has(node.id)

              return (
                <g
                  key={node.id}
                  data-node
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={(e) => {
                    e.stopPropagation()
                    setFocusedNode(focusedNode === node.id ? null : node.id)
                    if (evId) onSelect(evId)
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setFocusedNode(node.id)
                      if (evId) onSelect(evId)
                    }
                  }}
                >
                  {(isHighlight || isConnected) && (
                    <circle cx={node.x} cy={node.y} r={isHighlight ? 5 : 4} fill="var(--cs-accent)" opacity={0.15} />
                  )}
                  <circle
                    cx={node.x} cy={node.y}
                    r={isHighlight ? 3.2 : isConnected ? 2.8 : 2.2}
                    fill={dimmed ? 'var(--cs-surface)' : isHighlight ? 'var(--cs-accent-muted)' : 'var(--cs-card)'}
                    stroke={node.color}
                    strokeWidth={isHighlight ? 0.5 : 0.35}
                    opacity={dimmed ? 0.35 : 1}
                  />
                  <text
                    x={node.x} y={node.y + 5.5}
                    textAnchor="middle"
                    fill="var(--cs-text-muted)"
                    fontSize={2.8}
                    fontWeight={isHighlight ? 600 : 400}
                    opacity={dimmed ? 0.4 : 1}
                  >
                    {node.label.length > 14 ? node.label.slice(0, 13) + '…' : node.label}
                  </text>
                </g>
              )
            })}
          </g>
        </svg>

        <div className="absolute bottom-2 left-2 text-[9px] text-[var(--cs-text-muted)]">
          Scroll to zoom · Drag to pan · Click node for details
        </div>
      </div>

      <motion.div
        key={detailNode ?? 'empty'}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="min-h-[52px] px-4 py-3 rounded-lg bg-[var(--cs-surface)]"
      >
        {details && detailLabel ? (
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[var(--cs-text)]">{detailLabel}</div>
              <div className="text-[11px] text-[var(--cs-text-secondary)] mt-0.5">{details.desc}</div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-[10px] text-[var(--cs-text-muted)]">{details.type}</div>
              <div className="text-[11px] font-semibold text-[var(--cs-accent)]">{details.risk} risk</div>
            </div>
          </div>
        ) : (
          <div className="text-[11px] text-[var(--cs-text-muted)]">Hover or select a node to inspect correlation details</div>
        )}
      </motion.div>
    </div>
  )
}
